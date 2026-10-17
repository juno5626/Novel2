const express = require('express');
const cors = require('cors');
const path = require('path');
const os = require('os');
const fs = require('fs');
const puppeteer = require('puppeteer-core');

const app = express();
const PORT = process.env.PORT || 3000;

// OS별 브라우저(Chrome / Edge) 실행 경로 자동 탐색
function getBrowserPath() {
    if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
        return process.env.CHROME_PATH;
    }

    if (process.platform === 'darwin') {
        // macOS 경로
        const macPaths = [
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
            '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
            '/Applications/Chromium.app/Contents/MacOS/Chromium'
        ];
        const found = macPaths.find(p => fs.existsSync(p));
        if (found) return found;
        throw new Error('macOS에서 Chrome 또는 Edge 브라우저를 찾을 수 없습니다. Chrome을 설치해주세요.');
    } else if (process.platform === 'win32') {
        // Windows 경로
        const winPaths = [
            'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
            'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
            'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
        ];
        const found = winPaths.find(p => fs.existsSync(p));
        if (found) return found;
        return winPaths[0];
    } else {
        // Linux 경로
        const linuxPaths = [
            '/usr/bin/google-chrome',
            '/usr/bin/google-chrome-stable',
            '/usr/bin/chromium-browser',
            '/usr/bin/chromium'
        ];
        const found = linuxPaths.find(p => fs.existsSync(p));
        if (found) return found;
        return '/usr/bin/google-chrome';
    }
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ========================================================
// 서버 파일 영구 저장소 (다중 사용자 프로필 격리 지원)
// ========================================================
const DATA_DIR = path.join(__dirname, 'data');
const STORAGE_FILE = path.join(DATA_DIR, 'storage.json');

const DEFAULT_SEED_LIBRARY = [
    {
        id: '20',
        title: '게임 속 바바리안으로 살아남기',
        coverImg: 'https://apitk.peertrk.com/board_uploads/2026/05/31/103751_5ff493341414.webp',
        novelUrl: 'https://sbxh9.com/novel/20',
        totalEpisodes: '934화',
        lastReadUrl: 'https://sbxh9.com/novel/20/5611094',
        lastReadTitle: '뉴 노말 (2)',
        lastReadProgress: 45,
        updatedAt: Date.now()
    },
    {
        id: '54275',
        title: '별을 품은 소드마스터',
        coverImg: '',
        novelUrl: 'https://sbxh9.com/novel/54275',
        totalEpisodes: '286화',
        lastReadUrl: 'https://sbxh9.com/novel/54275/4931014',
        lastReadTitle: '179화',
        lastReadProgress: 10,
        updatedAt: Date.now() - 100000
    }
];

function readRawStorage() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORAGE_FILE)) {
        const initial = {
            profiles: {
                "준온": {
                    my_library: DEFAULT_SEED_LIBRARY,
                    last_read: null,
                    updatedAt: Date.now()
                }
            }
        };
        fs.writeFileSync(STORAGE_FILE, JSON.stringify(initial, null, 2), 'utf8');
        return initial;
    }

    try {
        const raw = JSON.parse(fs.readFileSync(STORAGE_FILE, 'utf8'));
        // 구버전 스키마 자동 마이그레이션
        if (!raw.profiles) {
            const migrated = {
                profiles: {
                    "준온": {
                        my_library: raw.my_library || DEFAULT_SEED_LIBRARY,
                        last_read: raw.last_read || null,
                        updatedAt: Date.now()
                    }
                }
            };
            fs.writeFileSync(STORAGE_FILE, JSON.stringify(migrated, null, 2), 'utf8');
            return migrated;
        }
        return raw;
    } catch (e) {
        return { profiles: { "준온": { my_library: DEFAULT_SEED_LIBRARY, last_read: null } } };
    }
}

function writeRawStorage(data) {
    try {
        if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(STORAGE_FILE, JSON.stringify(data, null, 2), 'utf8');
    } catch (e) {
        console.error('Storage write error:', e);
    }
}

function getProfilesList() {
    const raw = readRawStorage();
    return Object.keys(raw.profiles);
}

function getProfileData(name) {
    const raw = readRawStorage();
    if (!raw.profiles[name]) {
        raw.profiles[name] = {
            my_library: [],
            last_read: null,
            updatedAt: Date.now()
        };
        writeRawStorage(raw);
    }
    return raw.profiles[name];
}

function updateProfileData(name, { my_library, last_read }) {
    const raw = readRawStorage();
    if (!raw.profiles[name]) {
        raw.profiles[name] = { my_library: [], last_read: null, updatedAt: Date.now() };
    }
    if (my_library !== undefined) raw.profiles[name].my_library = my_library;
    if (last_read !== undefined) raw.profiles[name].last_read = last_read;
    raw.profiles[name].updatedAt = Date.now();
    writeRawStorage(raw);
}

function deleteProfile(name) {
    const raw = readRawStorage();
    delete raw.profiles[name];
    if (Object.keys(raw.profiles).length === 0) {
        raw.profiles["준온"] = { my_library: [], last_read: null, updatedAt: Date.now() };
    }
    writeRawStorage(raw);
}

// 캐시 저장소
const chapterCache = new Map();
const listCache = new Map();
const searchCache = new Map();

// 브라우저 싱글톤 관리
let browserInstance = null;

async function getBrowser() {
    if (browserInstance && browserInstance.connected) {
        return browserInstance;
    }
    const executablePath = getBrowserPath();
    browserInstance = await puppeteer.launch({
        executablePath,
        headless: 'new',
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-blink-features=AutomationControlled',
            '--disable-dev-shm-usage',
            '--window-size=1280,800'
        ]
    });
    browserInstance.on('disconnected', () => {
        browserInstance = null;
    });
    return browserInstance;
}

// 1. 소설 본문 파싱 함수
async function scrapeNovel(targetUrl) {
    if (chapterCache.has(targetUrl)) {
        console.log(`[Cache Hit] ${targetUrl}`);
        return chapterCache.get(targetUrl);
    }

    console.log(`[Scraping Start] ${targetUrl}`);
    const browser = await getBrowser();
    const page = await browser.newPage();
    
    try {
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0');
        
        await page.setRequestInterception(true);
        page.on('request', (req) => {
            const resourceType = req.resourceType();
            if (['image', 'media', 'font'].includes(resourceType)) {
                req.abort();
            } else {
                req.continue();
            }
        });

        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 35000 });

        const extracted = await page.waitForFunction(() => {
            const article = document.querySelector('article.novel-viewer');
            if (!article) return null;
            const targetDiv = article.querySelector('div[style*="--novel-font-size"]');
            if (!targetDiv || !targetDiv.__novelShadow) return null;
            
            const shadow = targetDiv.__novelShadow;
            let paragraphs = [];

            // 1. Shadow root 직접 자식인 <p> 태그들 (예: 게임 속 바바리안으로 살아남기 등)
            const pList = Array.from(shadow.querySelectorAll('p'))
                .map(p => p.textContent.trim())
                .filter(t => t.length > 0);

            if (pList.length > 0) {
                paragraphs = pList;
            } else {
                // 2. .text 요소 내부 줄바꿈 텍스트 (예: 별을 품은 소드마스터 등)
                const textContainer = shadow.querySelector('.text');
                if (textContainer && textContainer.textContent.trim()) {
                    paragraphs = textContainer.textContent
                        .split(/\n+/)
                        .map(line => line.trim())
                        .filter(line => line.length > 0);
                }
            }

            // 3. 대체 Fallback: Shadow 전체 텍스트
            if (paragraphs.length === 0 && shadow.children.length > 1) {
                const rawText = shadow.textContent.trim();
                if (rawText) {
                    paragraphs = rawText.split(/\n+/).map(l => l.trim()).filter(Boolean);
                }
            }

            if (paragraphs.length === 0) return null;

            // 제목 추출
            let title = '';
            const h1 = shadow.querySelector('h1')?.innerText || document.querySelector('h1.ne-h1')?.innerText || document.querySelector('h1')?.innerText;
            const docTitle = document.title ? document.title.split('|')[0].trim() : '';
            if (h1 && h1.trim()) {
                title = h1.trim();
            } else if (docTitle) {
                title = docTitle;
            } else {
                title = '소설 회차';
            }

            let prevUrl = null;
            let nextUrl = null;

            const navLinks = Array.from(document.querySelectorAll('a'));
            for (const a of navLinks) {
                const text = a.innerText.trim();
                const href = a.getAttribute('href');
                if (!href) continue;

                if (text.includes('이전화')) {
                    prevUrl = new URL(href, window.location.href).href;
                } else if (text.includes('다음화')) {
                    nextUrl = new URL(href, window.location.href).href;
                }
            }

            return {
                title,
                paragraphs,
                prevUrl,
                nextUrl
            };
        }, { timeout: 25000 });

        const result = await extracted.jsonValue();
        result.url = targetUrl;
        
        // 목록 링크 계산
        const listMatch = targetUrl.match(/novel\/(\d+)/);
        result.listUrl = listMatch ? `https://sbxh9.com/novel/${listMatch[1]}` : null;
        
        chapterCache.set(targetUrl, result);
        console.log(`[Scraping Success] ${result.title} (${result.paragraphs.length} paragraphs)`);
        return result;

    } finally {
        await page.close().catch(() => {});
    }
}

// 2. 전체 회차 목록(목차) 파싱 함수
async function scrapeEpisodeList(targetUrl, forceRefresh = false) {
    const listMatch = targetUrl.match(/novel\/(\d+)/);
    const listUrl = listMatch ? `https://sbxh9.com/novel/${listMatch[1]}` : targetUrl;
    const novelId = listMatch ? listMatch[1] : null;

    if (!forceRefresh && listCache.has(listUrl)) {
        console.log(`[List Cache Hit] ${listUrl}`);
        return listCache.get(listUrl);
    }

    console.log(`[Scraping Episode List] ${listUrl}`);
    const browser = await getBrowser();
    const page = await browser.newPage();

    try {
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0');
        await page.setRequestInterception(true);
        page.on('request', (req) => {
            if (['image', 'media', 'font', 'stylesheet'].includes(req.resourceType())) {
                req.abort();
            } else {
                req.continue();
            }
        });

        await page.goto(listUrl, { waitUntil: 'domcontentloaded', timeout: 35000 });
        await new Promise(r => setTimeout(r, 1500));

        const data = await page.evaluate(async (lUrl, nId) => {
            const novelTitle = (document.querySelector('h1') || document.querySelector('.title') || {}).innerText || '소설 목록';
            const links = Array.from(document.querySelectorAll('a.novel-ep-link'));

            const seenIds = new Set();
            const allEpisodes = [];

            // 1. 초기 렌더링된 DOM 회차 목록 수집
            for (const a of links) {
                const num = a.querySelector('.ne-num')?.innerText.trim() || '';
                const title = a.querySelector('.ne-title')?.innerText.trim() || a.innerText.trim();
                const href = a.getAttribute('href');
                if (!href) continue;
                const fullUrl = new URL(href, window.location.href).href;
                const epIdMatch = href.match(/\/novel\/\d+\/(\d+)/);
                const epId = epIdMatch ? epIdMatch[1] : href;

                if (!seenIds.has(epId)) {
                    seenIds.add(epId);
                    allEpisodes.push({
                        id: epId,
                        num,
                        title,
                        url: fullUrl
                    });
                }
            }

            // 2. sbxh9.com 내부 윈도우 API를 통해 1화까지 전체 회차 고속 수집
            // (DOM 슬라이딩 윈도우 300개 제한 우회 및 대용량 소설 완전 수집)
            if (nId && allEpisodes.length > 0) {
                const lastLoaded = allEpisodes[allEpisodes.length - 1];
                let cursor = null;
                if (lastLoaded) {
                    const numVal = parseInt(lastLoaded.num, 10);
                    cursor = !isNaN(numVal) ? `${numVal}:${lastLoaded.id}` : null;
                }

                let loopCount = 0;
                let hasOlder = true;

                while (hasOlder && cursor && loopCount < 80) { // 최대 8,000화 이상 지원
                    loopCount++;
                    try {
                        const res = await fetch(`/api/novel/${nId}/episodes/window?direction=older&cursor=${encodeURIComponent(cursor)}`);
                        if (!res.ok) break;
                        const json = await res.json();
                        if (!json.ok || !json.items || json.items.length === 0) break;

                        for (const item of json.items) {
                            const epId = String(item.id);
                            if (!seenIds.has(epId)) {
                                seenIds.add(epId);
                                allEpisodes.push({
                                    id: epId,
                                    num: item.episodeLabel || `${item.number}화`,
                                    title: item.title || item.episodeLabel || `${item.number}화`,
                                    url: `https://sbxh9.com/novel/${nId}/${epId}`
                                });
                            }
                        }

                        hasOlder = Boolean(json.hasOlder);
                        cursor = json.olderCursor;
                    } catch (err) {
                        break;
                    }
                }
            }

            return {
                novelTitle: novelTitle.trim(),
                listUrl: lUrl,
                totalCount: allEpisodes.length,
                episodes: allEpisodes.map(ep => ({
                    num: ep.num,
                    title: ep.title,
                    url: ep.url
                }))
            };
        }, listUrl, novelId);

        listCache.set(listUrl, data);
        console.log(`[List Scraping Success] ${data.novelTitle} (Total ${data.totalCount} episodes)`);
        return data;

    } finally {
        await page.close().catch(() => {});
    }
}

// 3. 소설 검색 함수
async function scrapeSearch(query) {
    const trimmed = query.trim();
    if (!trimmed) return [];
    if (searchCache.has(trimmed)) {
        console.log(`[Search Cache Hit] ${trimmed}`);
        return searchCache.get(trimmed);
    }

    console.log(`[Searching] query: ${trimmed}`);
    const searchUrl = `https://sbxh9.com/search?q=${encodeURIComponent(trimmed)}`;
    const browser = await getBrowser();
    const page = await browser.newPage();

    try {
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0');
        await page.setRequestInterception(true);
        page.on('request', (req) => {
            if (['media', 'font'].includes(req.resourceType())) {
                req.abort();
            } else {
                req.continue();
            }
        });

        await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await new Promise(r => setTimeout(r, 2000));

        const results = await page.evaluate(() => {
            const cards = Array.from(document.querySelectorAll('a.novel-card, .novel-item, a[href*="/novel/"]')).filter(a => {
                const h = a.getAttribute('href');
                return h && h.match(/^\/novel\/\d+$/);
            });

            const seen = new Set();
            const list = [];

            for (const a of cards) {
                const href = a.getAttribute('href');
                if (!href || seen.has(href)) continue;
                seen.add(href);

                const fullUrl = new URL(href, window.location.href).href;
                const idMatch = href.match(/novel\/(\d+)/);
                const id = idMatch ? idMatch[1] : '';

                const imgEl = a.querySelector('img');
                const coverImg = imgEl ? (imgEl.getAttribute('data-src') || imgEl.src || '') : '';

                const textLines = a.innerText.split('\n').map(l => l.trim()).filter(Boolean);
                
                // 에피소드 수 추출 (예: 934화)
                const epMatch = a.innerText.match(/(\d{1,4}(?:,\d{3})*)\s*화/);
                const totalEpisodes = epMatch ? `${epMatch[1]}화` : '';

                // 제목 정제 (완결, 소설, NEW 등의 태그 제거)
                let title = '';
                for (const line of textLines) {
                    if (['완결', '소설', 'NEW', '무료'].includes(line) || line.match(/^\d\.\d$/) || line.includes('카카오') || line.includes('네이버') || line.includes('문피아')) {
                        continue;
                    }
                    if (line.endsWith('화') || line.match(/^\d{1,2}\/\d{1,2}$/)) {
                        continue;
                    }
                    if (line.length >= 2) {
                        title = line;
                        break;
                    }
                }

                if (!title) {
                    title = textLines[0] || '제목 없음';
                }

                list.push({
                    id,
                    title,
                    coverImg,
                    novelUrl: fullUrl,
                    totalEpisodes,
                    meta: textLines.slice(0, 4).join(' · ')
                });
            }

            return list;
        });

        searchCache.set(trimmed, results);
        console.log(`[Search Success] Found ${results.length} novels for "${trimmed}"`);
        return results;

    } finally {
        await page.close().catch(() => {});
    }
}

// API: 소설 검색 요청
app.get('/api/search', async (req, res) => {
    const q = req.query.q || '';
    if (!q || !q.trim()) {
        return res.json({ ok: true, data: [] });
    }

    try {
        const data = await scrapeSearch(q);
        res.json({ ok: true, data });
    } catch (err) {
        console.error('[Search Error]', err);
        res.status(500).json({ ok: false, error: `검색 실패: ${err.message}` });
    }
});

// API: 소설 본문 요청
app.post('/api/fetch-novel', async (req, res) => {
    const { url } = req.body;
    if (!url || !url.startsWith('http')) {
        return res.status(400).json({ ok: false, error: '유효한 URL을 입력해주세요.' });
    }

    try {
        const data = await scrapeNovel(url);
        res.json({ ok: true, data });
    } catch (err) {
        console.error('[Scrape Error]', err);
        res.status(500).json({ 
            ok: false, 
            error: `소설 본문을 가져오는 데 실패했습니다: ${err.message}` 
        });
    }
});

// API: 전체 회차 목록 요청
app.post('/api/fetch-episodes', async (req, res) => {
    const { url, forceRefresh } = req.body;
    if (!url || !url.startsWith('http')) {
        return res.status(400).json({ ok: false, error: '유효한 URL을 입력해주세요.' });
    }

    try {
        const data = await scrapeEpisodeList(url, Boolean(forceRefresh));
        res.json({ ok: true, data });
    } catch (err) {
        console.error('[Episode List Error]', err);
        res.status(500).json({ 
            ok: false, 
            error: `회차 목록을 가져오는 데 실패했습니다: ${err.message}` 
        });
    }
});

// API: 전체 프로필 목록 조회
app.get('/api/profiles', (req, res) => {
    res.json({ ok: true, profiles: getProfilesList() });
});

// API: 프로필별 영구 저장소 조회
app.get('/api/storage', (req, res) => {
    const profile = req.query.profile || '준온';
    const data = getProfileData(profile);
    res.json({ ok: true, profile, data });
});

// API: 프로필별 서재 & 읽던 위치 동기화 저장
app.post('/api/storage/sync', (req, res) => {
    const { profile, my_library, last_read } = req.body;
    const profileName = profile || '준온';
    updateProfileData(profileName, { my_library, last_read });
    res.json({ ok: true });
});

// API: 프로필 삭제
app.post('/api/profiles/delete', (req, res) => {
    const { profile } = req.body;
    if (profile) deleteProfile(profile);
    res.json({ ok: true, profiles: getProfilesList() });
});

// 로컬 IP 주소 탐색
function getLocalIp() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

// 서버 시작
app.listen(PORT, '0.0.0.0', async () => {
    const localIp = getLocalIp();
    console.log(`\n======================================================`);
    console.log(`📖 프리미엄 모바일 웹소설 뷰어 서버 준비 완료!`);
    console.log(`- 💻 PC 브라우저 접속:   http://localhost:${PORT}`);
    console.log(`- 📱 핸드폰 브라우저 접속: http://${localIp}:${PORT}`);
    console.log(`======================================================\n`);

    try {
        await getBrowser();
        console.log('⚡ 스크래퍼 헤드리스 브라우저 엔진이 예열되었습니다.');
    } catch (e) {
        console.error('헤드리스 브라우저 기동 오류:', e.message);
    }
});
