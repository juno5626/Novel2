// ========================================================
// Mobile Web Novel Platform & Reader App.js
// ========================================================

document.addEventListener('DOMContentLoaded', () => {
    // --------------------------------------------------------
    // 1. DOM 요소 선택
    // --------------------------------------------------------
    
    // 뷰 섹션들
    const viewBookshelf = document.getElementById('view-bookshelf');
    const viewEpisodes = document.getElementById('view-episodes');
    const viewReader = document.getElementById('view-reader');

    // 공통 및 뷰어 바 요소
    const progressBar = document.getElementById('progress-bar');
    const topBar = document.getElementById('top-bar');
    const bottomBar = document.getElementById('bottom-bar');
    const pageProgressText = document.getElementById('page-progress-text');
    const headerTitle = document.getElementById('header-title');

    const loadingOverlay = document.getElementById('loading-overlay');
    const loadingText = document.getElementById('loading-text');

    // 서재 뷰 요소
    const bsResumeBanner = document.getElementById('bookshelf-resume-banner');
    const bsResumeNovelTitle = document.getElementById('bs-resume-novel-title');
    const bsResumeChapter = document.getElementById('bs-resume-chapter');
    const bsResumeFill = document.getElementById('bs-resume-fill');
    const bsResumePercent = document.getElementById('bs-resume-percent');
    const btnBsResumePlay = document.getElementById('btn-bs-resume-play');

    const searchTriggerBox = document.getElementById('search-trigger-box');
    const btnOpenSearchModal = document.getElementById('btn-open-search-modal');
    const bookshelfGrid = document.getElementById('bookshelf-grid');
    const bookshelfEmpty = document.getElementById('bookshelf-empty');
    const bookshelfCount = document.getElementById('bookshelf-count');

    // 회차 목록 뷰 요소
    const btnEpBackBookshelf = document.getElementById('btn-ep-back-bookshelf');
    const epHeaderTitle = document.getElementById('ep-header-title');
    const epNovelCover = document.getElementById('ep-novel-cover');
    const epNovelTitle = document.getElementById('ep-novel-title');
    const epNovelMeta = document.getElementById('ep-novel-meta');
    const btnReadFirst = document.getElementById('btn-read-first');
    const btnReadResume = document.getElementById('btn-read-resume');
    const inputSearchEpisodes = document.getElementById('input-search-episodes');
    const btnClearEpSearch = document.getElementById('btn-clear-ep-search');
    const btnSortEpisodes = document.getElementById('btn-sort-episodes');
    const episodesListContainer = document.getElementById('episodes-list-container');

    // 리더 뷰 요소
    const readerWrapper = document.getElementById('reader-wrapper');
    const novelTitle = document.getElementById('novel-title');
    const novelBody = document.getElementById('novel-body');
    const chapterNavBottom = document.getElementById('chapter-nav-bottom');
    const btnPrevEp = document.getElementById('btn-prev-ep');
    const btnNextEp = document.getElementById('btn-next-ep');
    const btnBottomList = document.getElementById('btn-bottom-list');
    const btnQuickPrev = document.getElementById('btn-quick-prev');
    const btnQuickNext = document.getElementById('btn-quick-next');
    const btnQuickList = document.getElementById('btn-quick-list');
    const btnReaderBack = document.getElementById('btn-reader-back');
    const btnReaderHome = document.getElementById('btn-reader-home');

    // 검색 모달 요소
    const searchModal = document.getElementById('search-modal');
    const searchModalBackdrop = document.getElementById('search-modal-backdrop');
    const btnCloseSearchModal = document.getElementById('btn-close-search-modal');
    const globalSearchInput = document.getElementById('global-search-input');
    const btnGlobalClear = document.getElementById('btn-global-clear');
    const searchResultsContainer = document.getElementById('search-results-container');

    // 설정 모달 요소
    const settingsModal = document.getElementById('settings-modal');
    const settingsBackdrop = document.getElementById('settings-backdrop');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const btnBookshelfSettings = document.getElementById('btn-bookshelf-settings');
    const btnEpisodesSettings = document.getElementById('btn-episodes-settings');
    const btnReaderSettings = document.getElementById('btn-reader-settings');

    const fontSlider = document.getElementById('font-size-slider');
    const fontSizeVal = document.getElementById('font-size-val');
    const btnSizeDown = document.getElementById('btn-size-down');
    const btnSizeUp = document.getElementById('btn-size-up');

    // 프로필 모달 요소
    const btnSwitchProfile = document.getElementById('btn-switch-profile');
    const currentProfileName = document.getElementById('current-profile-name');
    const profileModal = document.getElementById('profile-modal');
    const profileBackdrop = document.getElementById('profile-backdrop');
    const btnCloseProfileModal = document.getElementById('btn-close-profile-modal');
    const profileListContainer = document.getElementById('profile-list-container');
    const inputNewProfileName = document.getElementById('input-new-profile-name');
    const btnCreateProfile = document.getElementById('btn-create-profile');

    // --------------------------------------------------------
    // 2. 전역 상태 변수
    // --------------------------------------------------------
    let currentView = 'bookshelf'; // 'bookshelf' | 'episodes' | 'reader'
    let activeProfile = localStorage.getItem('reader_active_profile') || '준온';
    if (currentProfileName) currentProfileName.innerText = activeProfile;
    
    // 현재 선택된 소설 정보
    let selectedNovel = {
        id: null,
        title: '',
        novelUrl: '',
        coverImg: ''
    };

    // 회차 목록 상태
    let allEpisodes = [];
    let sortDescending = true; // true: 최신순, false: 1화부터

    // 현재 읽고 있는 회차 정보
    let currentChapterUrl = null;
    let currentChapterTitle = null;
    let currentNextUrl = null;
    let currentPrevUrl = null;
    let isFetching = false;
    let scrollSaveTimer = null;
    let searchDebounceTimer = null;

    // --------------------------------------------------------
    // 3. 서재(LocalStorage) 초기화 및 관리
    // --------------------------------------------------------
    const DEFAULT_SEED_NOVELS = [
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

    function getLibrary() {
        try {
            const raw = localStorage.getItem('reader_my_library');
            if (!raw) {
                localStorage.setItem('reader_my_library', JSON.stringify(DEFAULT_SEED_NOVELS));
                return DEFAULT_SEED_NOVELS;
            }
            return JSON.parse(raw);
        } catch (e) {
            return DEFAULT_SEED_NOVELS;
        }
    }

    let serverSyncTimer = null;
    function syncWithServer(payload) {
        clearTimeout(serverSyncTimer);
        serverSyncTimer = setTimeout(() => {
            fetch('/api/storage/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ profile: activeProfile, ...payload })
            }).catch(e => console.warn('Sync failed:', e));
        }, 500);
    }

    async function loadServerStorage(profileToLoad = activeProfile) {
        try {
            const res = await fetch(`/api/storage?profile=${encodeURIComponent(profileToLoad)}`);
            const json = await res.json();
            if (json.ok && json.data) {
                const lib = json.data.my_library || [];
                localStorage.setItem('reader_my_library', JSON.stringify(lib));

                if (json.data.last_read) {
                    localStorage.setItem('reader_last_read', JSON.stringify(json.data.last_read));
                } else {
                    localStorage.removeItem('reader_last_read');
                }
                renderBookshelf();
            }
        } catch (e) {
            console.warn('Server storage sync skipped:', e);
        }
    }

    // 프로필 전환 및 관리 로직
    async function selectProfile(name) {
        if (!name) return;
        activeProfile = name;
        localStorage.setItem('reader_active_profile', name);
        if (currentProfileName) currentProfileName.innerText = name;
        closeProfileModal();
        await loadServerStorage(name);
    }

    function openProfileModal() {
        profileModal.classList.add('open');
        profileBackdrop.classList.add('active');
        renderProfileList();
    }

    function closeProfileModal() {
        profileModal.classList.remove('open');
        profileBackdrop.classList.remove('active');
    }

    async function renderProfileList() {
        profileListContainer.innerHTML = '<div class="episodes-loading">프로필 목록 불러오는 중...</div>';
        try {
            const res = await fetch('/api/profiles');
            const json = await res.json();
            const profiles = json.profiles || ['준온'];

            profileListContainer.innerHTML = profiles.map(pName => {
                const isActive = (pName === activeProfile);
                const initial = pName.slice(0, 1).toUpperCase();
                return `
                    <div class="profile-card ${isActive ? 'active' : ''}" data-profile="${pName}">
                        <div class="profile-avatar">${initial}</div>
                        <div class="profile-name">${pName}</div>
                        ${isActive ? '<span class="profile-active-tag">선택됨</span>' : ''}
                        ${profiles.length > 1 ? `<button class="profile-delete-btn" data-delete-profile="${pName}" title="프로필 삭제">✕</button>` : ''}
                    </div>
                `;
            }).join('');

            // 이벤트 바인딩
            profileListContainer.querySelectorAll('.profile-card').forEach(card => {
                card.addEventListener('click', (e) => {
                    const deleteBtn = e.target.closest('.profile-delete-btn');
                    if (deleteBtn) {
                        e.stopPropagation();
                        deleteProfile(deleteBtn.dataset.deleteProfile);
                        return;
                    }
                    selectProfile(card.dataset.profile);
                });
            });

        } catch (e) {
            profileListContainer.innerHTML = '<div class="episodes-empty">프로필을 불러오지 못했습니다.</div>';
        }
    }

    async function createNewProfile() {
        const name = (inputNewProfileName.value || '').trim();
        if (!name) {
            alert('프로필 이름을 입력해주세요.');
            return;
        }
        inputNewProfileName.value = '';
        await selectProfile(name);
    }

    async function deleteProfile(name) {
        if (!confirm(`'${name}' 프로필과 서재를 삭제하시겠습니까?`)) return;
        try {
            const res = await fetch('/api/profiles/delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ profile: name })
            });
            const json = await res.json();
            const remaining = json.profiles || ['준온'];
            if (activeProfile === name) {
                await selectProfile(remaining[0]);
            } else {
                renderProfileList();
            }
        } catch (e) {
            alert('프로필 삭제 실패: ' + e.message);
        }
    }

    function saveLibrary(lib) {
        localStorage.setItem('reader_my_library', JSON.stringify(lib));
        syncWithServer({ my_library: lib });
    }

    function addNovelToLibrary(novel) {
        const lib = getLibrary();
        const existingIdx = lib.findIndex(n => n.novelUrl === novel.novelUrl);
        if (existingIdx >= 0) {
            lib[existingIdx] = { ...lib[existingIdx], ...novel, updatedAt: Date.now() };
        } else {
            lib.unshift({
                id: novel.id || String(Date.now()),
                title: novel.title,
                coverImg: novel.coverImg || '',
                novelUrl: novel.novelUrl,
                totalEpisodes: novel.totalEpisodes || '',
                lastReadUrl: novel.lastReadUrl || null,
                lastReadTitle: novel.lastReadTitle || null,
                lastReadProgress: 0,
                updatedAt: Date.now()
            });
        }
        saveLibrary(lib);
        renderBookshelf();
    }

    function removeNovelFromLibrary(novelUrl) {
        if (!confirm('이 소설을 내 서재에서 삭제하시겠습니까?')) return;
        let lib = getLibrary();
        lib = lib.filter(n => n.novelUrl !== novelUrl);
        saveLibrary(lib);
        renderBookshelf();
        if (currentView === 'episodes' && selectedNovel.novelUrl === novelUrl) {
            switchView('bookshelf');
        }
    }

    // --------------------------------------------------------
    // 4. 화면 전환(SPA Navigation) 관리
    // --------------------------------------------------------
    function switchView(viewName, pushHistory = true) {
        currentView = viewName;
        viewBookshelf.classList.add('hidden');
        viewEpisodes.classList.add('hidden');
        viewReader.classList.add('hidden');

        if (viewName === 'bookshelf') {
            viewBookshelf.classList.remove('hidden');
            progressBar.style.width = '0%';
            document.title = '내 서재 - 모바일 웹소설 뷰어';
            renderBookshelf();
            window.scrollTo(0, 0);
        } else if (viewName === 'episodes') {
            viewEpisodes.classList.remove('hidden');
            progressBar.style.width = '0%';
            document.title = `${selectedNovel.title || '회차 목록'} - 모바일 웹소설 뷰어`;
            window.scrollTo(0, 0);
        } else if (viewName === 'reader') {
            viewReader.classList.remove('hidden');
            topBar.classList.remove('hidden');
            bottomBar.classList.remove('hidden');
            document.title = `${currentChapterTitle || '소설 뷰어'} - 모바일 웹소설 뷰어`;
        }

        if (pushHistory) {
            history.pushState({ view: viewName, novelUrl: selectedNovel.novelUrl, chapterUrl: currentChapterUrl }, '', `#${viewName}`);
        }
    }

    window.addEventListener('popstate', (e) => {
        if (e.state && e.state.view) {
            switchView(e.state.view, false);
        } else {
            switchView('bookshelf', false);
        }
    });

    // --------------------------------------------------------
    // 5. [내 서재] 화면 렌더링
    // --------------------------------------------------------
    function renderBookshelf() {
        const lib = getLibrary();
        bookshelfCount.innerText = `${lib.length}작품`;

        // 최근 읽은 소설 배너 복원
        const lastReadRaw = localStorage.getItem('reader_last_read');
        let hasResume = false;
        if (lastReadRaw) {
            try {
                const lr = JSON.parse(lastReadRaw);
                if (lr && lr.url && lr.title) {
                    const matchedNovel = lib.find(n => lr.url.startsWith(n.novelUrl)) || { title: lr.title };
                    bsResumeNovelTitle.innerText = matchedNovel.title || lr.title;
                    bsResumeChapter.innerText = lr.title;
                    const percent = lr.progress || 0;
                    bsResumeFill.style.width = `${percent}%`;
                    bsResumePercent.innerText = `진행률 ${percent}%`;
                    
                    btnBsResumePlay.onclick = () => {
                        loadChapter(lr.url, lr.progress);
                    };

                    bsResumeBanner.classList.remove('hidden');
                    hasResume = true;
                }
            } catch (e) {}
        }
        if (!hasResume) {
            bsResumeBanner.classList.add('hidden');
        }

        // 그리드 렌더링
        if (lib.length === 0) {
            bookshelfGrid.innerHTML = '';
            bookshelfEmpty.classList.remove('hidden');
            return;
        }

        bookshelfEmpty.classList.add('hidden');
        bookshelfGrid.innerHTML = lib.map(novel => {
            const lastBadge = novel.lastReadTitle ? `📖 ${novel.lastReadTitle}` : (novel.totalEpisodes ? `총 ${novel.totalEpisodes}` : '첫 화 시작하기');
            const coverSrc = novel.coverImg || '';
            const fallbackSvg = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='150' height='200' fill='%2322252a'><rect width='100%' height='100%'/><text x='50%' y='50%' fill='%239ba1ad' dominant-baseline='middle' text-anchor='middle' font-size='14' font-weight='bold'>📖 소설</text></svg>`;

            return `
                <div class="bookshelf-card" data-url="${novel.novelUrl}">
                    <div class="card-cover-wrap">
                        <img class="card-cover" src="${coverSrc}" alt="${novel.title}" onerror="this.onerror=null; this.src='${fallbackSvg}';">
                        <span class="card-last-badge">${lastBadge}</span>
                        <button class="card-delete-btn" data-delete-url="${novel.novelUrl}" title="서재에서 삭제">✕</button>
                    </div>
                    <div class="card-body">
                        <h4 class="card-title">${novel.title}</h4>
                        <span class="card-meta">${novel.totalEpisodes ? `연재: ${novel.totalEpisodes}` : '최신 연재 중'}</span>
                    </div>
                </div>
            `;
        }).join('');

        // 카드 클릭 이벤트 바인딩
        bookshelfGrid.querySelectorAll('.bookshelf-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const deleteBtn = e.target.closest('.card-delete-btn');
                if (deleteBtn) {
                    e.stopPropagation();
                    removeNovelFromLibrary(deleteBtn.dataset.deleteUrl);
                    return;
                }
                const url = card.dataset.url;
                const novel = lib.find(n => n.novelUrl === url);
                if (novel) {
                    openEpisodeDirectory(novel.novelUrl, novel.title, novel.coverImg);
                }
            });
        });
    }

    // --------------------------------------------------------
    // 6. [회차 목록] 화면 로직
    // --------------------------------------------------------
    async function openEpisodeDirectory(novelUrl, novelTitle, coverImg) {
        selectedNovel = {
            id: (novelUrl.match(/novel\/(\d+)/) || [])[1] || null,
            title: novelTitle,
            novelUrl: novelUrl,
            coverImg: coverImg || ''
        };

        epHeaderTitle.innerText = novelTitle;
        epNovelTitle.innerText = novelTitle;
        epNovelMeta.innerText = '회차 목록 불러오는 중...';
        if (coverImg) {
            epNovelCover.src = coverImg;
        }

        switchView('episodes');
        episodesListContainer.innerHTML = '<div class="episodes-loading">회차 목록을 불러오는 중입니다...</div>';

        try {
            showLoading('전체 회차 목록을 불러오는 중...');
            const res = await fetch('/api/fetch-episodes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: novelUrl })
            });

            const json = await res.json();
            if (!json.ok) throw new Error(json.error || '회차 목록 로드 실패');

            const data = json.data;
            allEpisodes = data.episodes || [];
            selectedNovel.title = data.novelTitle || selectedNovel.title;
            epNovelTitle.innerText = selectedNovel.title;
            epHeaderTitle.innerText = selectedNovel.title;
            epNovelMeta.innerText = `총 ${allEpisodes.length}개 회차 연재 중`;

            // 서재 정보 갱신
            addNovelToLibrary({
                id: selectedNovel.id,
                title: selectedNovel.title,
                novelUrl: selectedNovel.novelUrl,
                coverImg: selectedNovel.coverImg,
                totalEpisodes: `${allEpisodes.length}화`
            });

            // 1화부터 / 이어보기 버튼 설정
            setupEpisodeActionButtons();

            // 회차 리스트 렌더링
            renderEpisodeItems();

        } catch (err) {
            episodesListContainer.innerHTML = `<div class="episodes-empty">회차 목록을 불러오지 못했습니다.<br><small>${err.message}</small></div>`;
        } finally {
            hideLoading();
        }
    }

    function setupEpisodeActionButtons() {
        if (allEpisodes.length === 0) return;

        // 1화 찾기 (목록 뒤에서부터 번호가 1화인 항목 검색, 없으면 마지막 항목)
        const firstEp = allEpisodes.slice().reverse().find(ep => ep.num === '1화' || ep.num === '1' || ep.title.includes('1화')) || allEpisodes[allEpisodes.length - 1] || allEpisodes[0];
        btnReadFirst.onclick = () => {
            loadChapter(firstEp.url);
        };

        // 최근 읽던 화 찾기
        const lib = getLibrary();
        const cur = lib.find(n => n.novelUrl === selectedNovel.novelUrl);
        if (cur && cur.lastReadUrl) {
            btnReadResume.innerText = `이어보기 (${cur.lastReadTitle || '읽던 화'})`;
            btnReadResume.onclick = () => {
                loadChapter(cur.lastReadUrl, cur.lastReadProgress);
            };
        } else {
            // 안 읽었으면 최신화 또는 1화
            btnReadResume.innerText = '최신화 읽기';
            btnReadResume.onclick = () => {
                loadChapter(allEpisodes[0].url);
            };
        }
    }

    function renderEpisodeItems() {
        const query = (inputSearchEpisodes.value || '').trim().toLowerCase();
        let filtered = allEpisodes.filter(ep => {
            if (!query) return true;
            return ep.title.toLowerCase().includes(query) || ep.num.toLowerCase().includes(query);
        });

        // 정렬
        filtered = sortDescending ? [...filtered] : [...filtered].reverse();

        if (filtered.length === 0) {
            episodesListContainer.innerHTML = '<div class="episodes-empty">검색 결과가 없습니다.</div>';
            return;
        }

        // 현재 읽던 화 정보
        const lib = getLibrary();
        const currentSaved = lib.find(n => n.novelUrl === selectedNovel.novelUrl);
        const lastUrl = currentSaved ? currentSaved.lastReadUrl : null;

        episodesListContainer.innerHTML = filtered.map(ep => {
            const isCurrent = (ep.url === lastUrl);
            const statusBadge = isCurrent 
                ? `<span class="episode-status-badge reading">읽는 중</span>` 
                : '';

            return `
                <div class="episode-card ${isCurrent ? 'active' : ''}" data-ep-url="${ep.url}">
                    <span class="episode-num">${ep.num}</span>
                    <span class="episode-title">${ep.title}</span>
                    ${statusBadge}
                </div>
            `;
        }).join('');

        // 클릭 이벤트
        episodesListContainer.querySelectorAll('.episode-card').forEach(card => {
            card.addEventListener('click', () => {
                const epUrl = card.dataset.epUrl;
                loadChapter(epUrl);
            });
        });
    }

    // 회차 검색 & 정렬 이벤트
    inputSearchEpisodes.addEventListener('input', () => {
        if (inputSearchEpisodes.value.trim().length > 0) {
            btnClearEpSearch.classList.remove('hidden');
        } else {
            btnClearEpSearch.classList.add('hidden');
        }
        renderEpisodeItems();
    });

    btnClearEpSearch.addEventListener('click', () => {
        inputSearchEpisodes.value = '';
        btnClearEpSearch.classList.add('hidden');
        renderEpisodeItems();
    });

    btnSortEpisodes.addEventListener('click', () => {
        sortDescending = !sortDescending;
        btnSortEpisodes.innerText = sortDescending ? '↕ 최신순' : '↕ 1화부터';
        renderEpisodeItems();
    });

    btnEpBackBookshelf.addEventListener('click', () => {
        switchView('bookshelf');
    });

    // --------------------------------------------------------
    // 7. [본문 뷰어] 로직 및 제스처/위치 저장
    // --------------------------------------------------------
    async function loadChapter(url, initialScrollRatio = 0) {
        if (isFetching || !url) return;
        isFetching = true;

        showLoading('소설 본문을 불러오는 중...');
        window.scrollTo({ top: 0, behavior: 'instant' });

        try {
            const res = await fetch('/api/fetch-novel', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });

            const json = await res.json();
            if (!json.ok) throw new Error(json.error || '본문을 불러오지 못했습니다.');

            const data = json.data;
            currentChapterUrl = data.url;
            currentChapterTitle = data.title;
            currentNextUrl = data.nextUrl;
            currentPrevUrl = data.prevUrl;

            // 소설 본문 렌더링
            headerTitle.innerText = data.title;
            novelTitle.innerText = data.title;

            novelBody.innerHTML = data.paragraphs.map(p => {
                const clean = p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                return `<p>${clean}</p>`;
            }).join('');

            // 이전화/다음화 버튼 상태 업데이트
            updateNavButtons();

            // 서재 및 최근 읽은 위치 갱신
            updateReadingProgress(currentChapterUrl, currentChapterTitle, initialScrollRatio || 0);

            // 뷰어 화면으로 전환
            switchView('reader');

            // 스크롤 복원
            if (initialScrollRatio > 0) {
                setTimeout(() => {
                    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
                    if (docHeight > 0) {
                        const targetY = (initialScrollRatio / 100) * docHeight;
                        window.scrollTo({ top: targetY, behavior: 'smooth' });
                    }
                }, 300);
            }

        } catch (err) {
            alert(`본문 로드 실패: ${err.message}`);
        } finally {
            isFetching = false;
            hideLoading();
        }
    }

    function updateNavButtons() {
        const hasPrev = !!currentPrevUrl;
        const hasNext = !!currentNextUrl;

        btnPrevEp.disabled = !hasPrev;
        btnNextEp.disabled = !hasNext;
        btnQuickPrev.disabled = !hasPrev;
        btnQuickNext.disabled = !hasNext;

        btnPrevEp.style.opacity = hasPrev ? '1' : '0.4';
        btnNextEp.style.opacity = hasNext ? '1' : '0.4';
        btnQuickPrev.style.opacity = hasPrev ? '1' : '0.4';
        btnQuickNext.style.opacity = hasNext ? '1' : '0.4';

        btnPrevEp.onclick = () => hasPrev && loadChapter(currentPrevUrl);
        btnNextEp.onclick = () => hasNext && loadChapter(currentNextUrl);
        btnQuickPrev.onclick = () => hasPrev && loadChapter(currentPrevUrl);
        btnQuickNext.onclick = () => hasNext && loadChapter(currentNextUrl);

        const openListHandler = () => {
            const listUrl = (currentChapterUrl.match(/^(https:\/\/sbxh9\.com\/novel\/\d+)/) || [])[1] || selectedNovel.novelUrl;
            openEpisodeDirectory(listUrl, selectedNovel.title || '회차 목록', selectedNovel.coverImg);
        };

        btnBottomList.onclick = openListHandler;
        btnQuickList.onclick = openListHandler;
        btnReaderBack.onclick = openListHandler;
        btnReaderHome.onclick = () => switchView('bookshelf');
    }

    function updateReadingProgress(url, title, percent) {
        const record = {
            url,
            title,
            progress: Math.round(percent),
            updatedAt: Date.now()
        };
        localStorage.setItem('reader_last_read', JSON.stringify(record));

        // 서재 목록에도 반영
        const lib = getLibrary();
        const baseMatch = url.match(/^(https:\/\/sbxh9\.com\/novel\/\d+)/);
        const baseUrl = baseMatch ? baseMatch[1] : null;

        if (baseUrl) {
            const idx = lib.findIndex(n => n.novelUrl === baseUrl);
            if (idx >= 0) {
                lib[idx].lastReadUrl = url;
                lib[idx].lastReadTitle = title;
                lib[idx].lastReadProgress = Math.round(percent);
                lib[idx].updatedAt = Date.now();
                saveLibrary(lib);
            }
        }

        syncWithServer({ last_read: record });
    }

    // 뷰어 중앙 탭 시 상/하단 바 토글
    readerWrapper.addEventListener('click', (e) => {
        if (e.target.closest('button') || e.target.closest('a') || e.target.closest('.bottom-sheet')) return;
        topBar.classList.toggle('hidden');
        bottomBar.classList.toggle('hidden');
    });

    // 스크롤 진행률 실시간 반영 및 위치 저장
    window.addEventListener('scroll', () => {
        if (currentView !== 'reader') return;
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))) : 0;
        
        progressBar.style.width = `${progress}%`;
        pageProgressText.innerText = `${progress}%`;

        if (currentChapterUrl && currentChapterTitle && docHeight > 0) {
            clearTimeout(scrollSaveTimer);
            scrollSaveTimer = setTimeout(() => {
                updateReadingProgress(currentChapterUrl, currentChapterTitle, progress);
            }, 300);
        }
    });

    // 좌우 터치 스와이프 이전화/다음화 이동
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;

    readerWrapper.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            touchStartTime = Date.now();
        }
    }, { passive: true });

    readerWrapper.addEventListener('touchend', (e) => {
        if (e.changedTouches.length === 1) {
            const deltaX = e.changedTouches[0].clientX - touchStartX;
            const deltaY = e.changedTouches[0].clientY - touchStartY;
            const deltaTime = Date.now() - touchStartTime;

            // 좌우 스와이프 감지 (최소 60px 이상, 수직 이동보다 수평 이동이 2배 이상 클 때)
            if (deltaTime < 400 && Math.abs(deltaX) > 60 && Math.abs(deltaX) > Math.abs(deltaY) * 2) {
                if (deltaX < 0 && currentNextUrl) {
                    loadChapter(currentNextUrl); // 왼쪽으로 밀기: 다음화
                } else if (deltaX > 0 && currentPrevUrl) {
                    loadChapter(currentPrevUrl); // 오른쪽으로 밀기: 이전화
                }
            }
        }
    }, { passive: true });

    // --------------------------------------------------------
    // 8. [통합 검색 모달] 로직
    // --------------------------------------------------------
    function openSearchModal() {
        searchModal.classList.add('open');
        searchModalBackdrop.classList.add('active');
        globalSearchInput.focus();
    }

    function closeSearchModal() {
        searchModal.classList.remove('open');
        searchModalBackdrop.classList.remove('active');
        globalSearchInput.blur();
    }

    searchTriggerBox.addEventListener('click', openSearchModal);
    btnOpenSearchModal.addEventListener('click', openSearchModal);
    btnCloseSearchModal.addEventListener('click', closeSearchModal);
    searchModalBackdrop.addEventListener('click', closeSearchModal);

    // 검색어 입력 디바운스
    globalSearchInput.addEventListener('input', () => {
        const val = globalSearchInput.value.trim();
        if (val.length > 0) {
            btnGlobalClear.classList.remove('hidden');
        } else {
            btnGlobalClear.classList.add('hidden');
        }

        clearTimeout(searchDebounceTimer);
        if (!val) {
            searchResultsContainer.innerHTML = `
                <div class="search-init-tip">
                    <p>🔍 찾고 싶은 소설 제목을 검색하세요.</p>
                </div>
            `;
            return;
        }

        searchResultsContainer.innerHTML = '<div class="episodes-loading">sbxh9.com에서 소설 검색 중...</div>';
        searchDebounceTimer = setTimeout(() => {
            executeSearch(val);
        }, 500);
    });

    globalSearchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            clearTimeout(searchDebounceTimer);
            const val = globalSearchInput.value.trim();
            if (val) executeSearch(val);
        }
    });

    btnGlobalClear.addEventListener('click', () => {
        globalSearchInput.value = '';
        btnGlobalClear.classList.add('hidden');
        globalSearchInput.focus();
        searchResultsContainer.innerHTML = `
            <div class="search-init-tip">
                <p>🔍 찾고 싶은 소설 제목을 검색하세요.</p>
            </div>
        `;
    });

    // 추천 칩 클릭 이벤트
    document.querySelectorAll('.chip-btn').forEach(chip => {
        chip.addEventListener('click', () => {
            const q = chip.dataset.query;
            globalSearchInput.value = q;
            btnGlobalClear.classList.remove('hidden');
            executeSearch(q);
        });
    });

    async function executeSearch(query) {
        try {
            const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
            const json = await res.json();
            if (!json.ok) throw new Error(json.error || '검색 실패');

            const results = json.data || [];
            if (results.length === 0) {
                searchResultsContainer.innerHTML = `<div class="episodes-empty">"${query}"에 대한 검색 결과가 없습니다.</div>`;
                return;
            }

            const lib = getLibrary();

            searchResultsContainer.innerHTML = results.map(item => {
                const isAdded = lib.some(n => n.novelUrl === item.novelUrl);
                const thumb = item.coverImg || '';
                const fallbackSvg = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='60' height='80' fill='%2322252a'><rect width='100%' height='100%'/><text x='50%' y='50%' fill='%239ba1ad' dominant-baseline='middle' text-anchor='middle' font-size='11'>📖</text></svg>`;

                return `
                    <div class="search-result-item" data-url="${item.novelUrl}">
                        <div class="search-thumb-wrap">
                            <img class="search-thumb" src="${thumb}" alt="${item.title}" onerror="this.onerror=null; this.src='${fallbackSvg}';">
                        </div>
                        <div class="search-info">
                            <h4 class="search-title">${item.title}</h4>
                            <div class="search-meta">${item.totalEpisodes ? `연재: ${item.totalEpisodes}` : '연재 중'} · ${item.meta || ''}</div>
                            <div class="search-actions">
                                <button class="search-add-btn ${isAdded ? 'added' : ''}" data-action="add">
                                    ${isAdded ? '✓ 서재에 있음' : '+ 서재 담기'}
                                </button>
                                <button class="search-view-btn" data-action="view">목록 보기</button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            // 검색 결과 버튼 이벤트
            searchResultsContainer.querySelectorAll('.search-result-item').forEach(el => {
                const url = el.dataset.url;
                const item = results.find(r => r.novelUrl === url);

                el.querySelector('[data-action="add"]').addEventListener('click', (e) => {
                    e.stopPropagation();
                    addNovelToLibrary(item);
                    e.target.classList.add('added');
                    e.target.innerText = '✓ 서재에 있음';
                });

                el.querySelector('[data-action="view"]').addEventListener('click', (e) => {
                    e.stopPropagation();
                    closeSearchModal();
                    openEpisodeDirectory(item.novelUrl, item.title, item.coverImg);
                });
            });

        } catch (err) {
            searchResultsContainer.innerHTML = `<div class="episodes-empty">검색 중 오류 발생: ${err.message}</div>`;
        }
    }

    // --------------------------------------------------------
    // 9. [독서 맞춤 설정] 모달
    // --------------------------------------------------------
    function openSettings() {
        settingsModal.classList.add('open');
        settingsBackdrop.classList.add('active');
    }

    function closeSettings() {
        settingsModal.classList.remove('open');
        settingsBackdrop.classList.remove('active');
    }

    btnBookshelfSettings.addEventListener('click', openSettings);
    btnEpisodesSettings.addEventListener('click', openSettings);
    btnReaderSettings.addEventListener('click', openSettings);
    btnCloseSettings.addEventListener('click', closeSettings);
    settingsBackdrop.addEventListener('click', closeSettings);

    // 프로필 모달 이벤트 리스너
    if (btnSwitchProfile) btnSwitchProfile.addEventListener('click', openProfileModal);
    if (btnCloseProfileModal) btnCloseProfileModal.addEventListener('click', closeProfileModal);
    if (profileBackdrop) profileBackdrop.addEventListener('click', closeProfileModal);
    if (btnCreateProfile) btnCreateProfile.addEventListener('click', createNewProfile);
    if (inputNewProfileName) {
        inputNewProfileName.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') createNewProfile();
        });
    }

    // 테마 설정
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const theme = btn.dataset.theme;
            applyTheme(theme);
            localStorage.setItem('reader_theme', theme);
        });
    });

    function applyTheme(theme) {
        document.body.classList.remove('theme-dark', 'theme-charcoal', 'theme-sepia', 'theme-light');
        document.body.classList.add(`theme-${theme}`);
        document.querySelectorAll('.theme-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.theme === theme);
        });
    }

    // 글꼴 설정
    document.querySelectorAll('.font-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const font = btn.dataset.font;
            applyFont(font);
            localStorage.setItem('reader_font', font);
        });
    });

    function applyFont(font) {
        document.body.classList.remove('font-ridi', 'font-noto-serif', 'font-pretendard');
        document.body.classList.add(font);
        document.querySelectorAll('.font-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.font === font);
        });
    }

    // 글자 크기 슬라이더
    fontSlider.addEventListener('input', (e) => {
        applyFontSize(e.target.value);
    });
    fontSlider.addEventListener('change', (e) => {
        localStorage.setItem('reader_font_size', e.target.value);
    });

    btnSizeDown.addEventListener('click', () => {
        let val = Math.max(14, parseInt(fontSlider.value, 10) - 1);
        applyFontSize(val);
        localStorage.setItem('reader_font_size', val);
    });

    btnSizeUp.addEventListener('click', () => {
        let val = Math.min(28, parseInt(fontSlider.value, 10) + 1);
        applyFontSize(val);
        localStorage.setItem('reader_font_size', val);
    });

    function applyFontSize(size) {
        document.documentElement.style.setProperty('--novel-font-size', `${size}px`);
        fontSlider.value = size;
        fontSizeVal.innerText = `${size}px`;
    }

    // 줄 간격
    document.querySelectorAll('.line-height-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const lh = btn.dataset.lh;
            applyLineHeight(lh);
            localStorage.setItem('reader_line_height', lh);
        });
    });

    function applyLineHeight(lh) {
        document.documentElement.style.setProperty('--novel-line-height', lh);
        document.querySelectorAll('.line-height-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.lh === lh);
        });
    }

    // 좌우 여백
    document.querySelectorAll('.padding-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const pad = btn.dataset.pad;
            applyPadding(pad);
            localStorage.setItem('reader_padding', pad);
        });
    });

    function applyPadding(pad) {
        document.documentElement.style.setProperty('--novel-padding', pad);
        document.querySelectorAll('.padding-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.pad === pad);
        });
    }

    // 로딩 인디케이터
    function showLoading(msg = '불러오는 중...') {
        loadingText.innerText = msg;
        loadingOverlay.classList.remove('hidden');
    }

    function hideLoading() {
        loadingOverlay.classList.add('hidden');
    }

    // --------------------------------------------------------
    // 10. 초기 실행
    // --------------------------------------------------------
    const savedTheme = localStorage.getItem('reader_theme') || 'dark';
    const savedFont = localStorage.getItem('reader_font') || 'font-ridi';
    const savedFontSize = localStorage.getItem('reader_font_size') || '18';
    const savedLineHeight = localStorage.getItem('reader_line_height') || '1.85';
    const savedPadding = localStorage.getItem('reader_padding') || '24px';

    applyTheme(savedTheme);
    applyFont(savedFont);
    applyFontSize(savedFontSize);
    applyLineHeight(savedLineHeight);
    applyPadding(savedPadding);

    // 첫 화면은 무조건 [내 서재]로 진입
    switchView('bookshelf', false);

    // 서버 영구 저장소에서 최신 서재 및 읽던 위치 동기화
    loadServerStorage();
});
