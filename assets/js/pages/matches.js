function escapeMatchHtml(value) {
    return String(value || '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
}

function escapeMatchJsString(value) {
    return String(value || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function bindMatchListEvents() {
    ['matchListContainer', 'matchListUpcomingContainer', 'matchListPastContainer', 'kampdetaljer-info', 'hjem-hero-match-container'].forEach((containerId) => {
        const container = document.getElementById(containerId);
        if (!container || container.dataset.matchEventsBound === 'true') return;

        container.dataset.matchEventsBound = 'true';
        container.addEventListener('click', (event) => {
            const actionEl = event.target.closest('[data-match-action]');
            if (!actionEl) return;

            const action = actionEl.dataset.matchAction;
            const matchId = actionEl.dataset.matchId;

            if (action === 'edit' || action === 'alert' || action === 'attendance' || action === 'tactics' || action === 'most-minutes-list') {
                event.stopPropagation();
            }

            if (action === 'go-back') {
                if (typeof window.goBackToPreviousPortalPage === 'function' && window.goBackToPreviousPortalPage()) {
                    return;
                }
                switchTab('kamper');
                return;
            }

            if (action === 'toggle-past-year') {
                event.stopPropagation();
                togglePastMatchYearGroup(actionEl);
                return;
            }

            if (action === 'most-minutes-list') {
                if (typeof window.showMatchSummaryMostMinutesPopup === 'function') {
                    window.showMatchSummaryMostMinutesPopup(actionEl);
                }
                return;
            }

            if (action === 'open-summary-card') {
                event.stopPropagation();
                event.preventDefault();
                if (typeof window.openMatchDetailsPanelFromSummary === 'function') {
                    window.openMatchDetailsPanelFromSummary(actionEl.dataset.summaryCard, matchId);
                }
                return;
            }

            if (!matchId) return;

            if (action === 'open-details') {
                if (actionEl.closest('[data-match-panel="motstanderinfo"]')) {
                    window.pendingMatchDetailsOpenPanel = 'motstanderinfo';
                }
                if (actionEl.closest('#hjem-hero-match-container')) {
                    window.pendingMatchDetailsBackTab = 'hjem';
                } else if (
                    !window.pendingMatchDetailsBackTab
                    && actionEl.closest('#matchListContainer, #matchListUpcomingContainer, #matchListPastContainer')
                ) {
                    window.pendingMatchDetailsBackTab = 'kamper';
                }
                window.showMatchDetails(matchId);
            } else if (action === 'edit') {
                window.openMatchModal(matchId);
            } else if (action === 'alert') {
                window.showMatchAlertModal(matchId);
            } else if (action === 'attendance') {
                window.openAttendanceModal(`match_${matchId}`);
            } else if (action === 'tactics') {
                window.goToMatchTactics(matchId);
            }
        });
        container.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;

            const actionEl = event.target.closest('[data-match-action="open-details"], [data-match-action="go-back"], [data-match-action="open-summary-card"]');
            if (!actionEl) return;

            event.preventDefault();
            const action = actionEl.dataset.matchAction;
            if (action === 'open-summary-card') {
                if (typeof window.openMatchDetailsPanelFromSummary === 'function') {
                    window.openMatchDetailsPanelFromSummary(actionEl.dataset.summaryCard, actionEl.dataset.matchId);
                }
                return;
            }
            if (action === 'go-back') {
                if (typeof window.goBackToPreviousPortalPage === 'function' && window.goBackToPreviousPortalPage()) {
                    return;
                }
                switchTab('kamper');
                return;
            }

            const matchId = actionEl.dataset.matchId;
            if (matchId) {
                if (actionEl.closest('#hjem-hero-match-container')) {
                    window.pendingMatchDetailsBackTab = 'hjem';
                } else if (
                    !window.pendingMatchDetailsBackTab
                    && actionEl.closest('#matchListContainer, #matchListUpcomingContainer, #matchListPastContainer')
                ) {
                    window.pendingMatchDetailsBackTab = 'kamper';
                }
                window.showMatchDetails(matchId);
            }
        });
    });
}

function bindMatchStatsEvents() {
    const panel = document.querySelector('#kampdetaljer-info .match-stats-panel');
    if (panel && panel.dataset.matchStatEventsBound !== 'true') {
        panel.dataset.matchStatEventsBound = 'true';

        panel.addEventListener('click', (event) => {
            const accordionToggle = event.target.closest('[data-stats-accordion-toggle]');
            if (accordionToggle && panel.contains(accordionToggle)) {
                if (event.target.closest('[data-stats-summary-bors]')) {
                    const row = accordionToggle.closest('.match-stats-player-row');
                    const playerKey = row?.dataset?.playerKey || '';
                    if (playerKey) setMatchStatsAccordionOpen(playerKey, true);
                    const ratingSelect = row?.querySelector('.player-rating-select');
                    if (ratingSelect) {
                        event.preventDefault();
                        event.stopPropagation();
                        ratingSelect.focus({ preventScroll: true });
                        if (typeof ratingSelect.showPicker === 'function') {
                            try { ratingSelect.showPicker(); } catch (_) { /* ignore */ }
                        }
                    }
                    syncMatchStatsPlayerSummary(row);
                    return;
                }
                event.preventDefault();
                const playerKey = accordionToggle.closest('.match-stats-player-row')?.dataset?.playerKey || '';
                toggleMatchStatsAccordion(playerKey);
                return;
            }

            const actionEl = event.target.closest('[data-match-stat-action]');
            if (!actionEl) return;

            const action = actionEl.dataset.matchStatAction;
            if (action === 'bench-toggle') {
                window.toggleBenchOnly(actionEl);
                window.updateMatchStatsResultBar();
                syncMatchStatsPlayerSummary(actionEl.closest('.match-stats-player-row'));
            } else if (action === 'yellow-card') {
                window.toggleCard(actionEl, 'yellow');
                syncMatchStatsPlayerSummary(actionEl.closest('.match-stats-player-row'));
            } else if (action === 'red-card') {
                window.toggleCard(actionEl, 'red');
                syncMatchStatsPlayerSummary(actionEl.closest('.match-stats-player-row'));
            } else if (action === 'motm-toggle') {
                window.toggleMotm(actionEl);
                panel.querySelectorAll('.match-stats-player-row.is-accordion').forEach((row) => {
                    syncMatchStatsPlayerSummary(row);
                });
            } else if (action === 'rating-guide-select') {
                const rating = Number(actionEl.dataset.rating);
                if (!Number.isNaN(rating)) window.selectMatchRatingFromGuide(actionEl, rating);
                syncMatchStatsPlayerSummary(actionEl.closest('.match-stats-player-row'));
            } else if (action === 'squad-filter') {
                event.preventDefault();
                setMatchStatsSquadFilter(actionEl.dataset.filter || 'ALL');
            }
        });

        panel.addEventListener('change', (event) => {
            if (event.target.matches('.player-goals-input, #match-stats-opponent-goals, #match-stats-penalties-enabled, #match-stats-penalty-bsk, #match-stats-penalty-opponent')) {
                window.updateMatchStatsResultBar();
            }
            if (event.target.matches('#match-stats-penalties-enabled')) {
                window.toggleMatchStatsPenaltyFields();
            }

            const select = event.target.closest('[data-match-stat-action="rating-select"]');
            if (select) window.updateMatchRatingHint(select);
            if (event.target.matches('.player-goals-input, .player-assists-input, .player-rating-select, .player-minutes-input')) {
                syncMatchStatsPlayerSummary(event.target.closest('.match-stats-player-row'));
            }
        });

        panel.addEventListener('input', (event) => {
            if (event.target.matches('#match-stats-opponent-goals, #match-stats-penalty-bsk, #match-stats-penalty-opponent')) {
                window.updateMatchStatsResultBar();
            }
            if (event.target.matches('.player-minutes-input')) {
                const raw = String(event.target.value || '').trim();
                event.target.classList.toggle('is-empty', raw === '');
                syncMatchStatsPlayerSummary(event.target.closest('.match-stats-player-row'));
            }
        });

        panel.addEventListener('focusin', (event) => {
            const select = event.target.closest('[data-match-stat-action="rating-select"]');
            if (select) window.updateMatchRatingHint(select);
        });

        panel.addEventListener('mouseover', (event) => {
            if (event.target.matches('[data-match-stat-action="rating-select"]')) {
                window.updateMatchRatingHint(event.target);
            }
        });
    }

    bindMatchSubsPanelEvents();
}

function bindMatchSubsPanelEvents() {
    const root = document.getElementById('kampdetaljer-info');
    if (!root || root.dataset.matchSubsEventsBound === 'true') return;
    root.dataset.matchSubsEventsBound = 'true';

    root.addEventListener('click', (event) => {
        const actionEl = event.target.closest('[data-match-stat-action="sub-log-edit"]');
        if (!actionEl || !root.contains(actionEl)) return;
        window.openMatchSubsLogEditor(actionEl.dataset.kind, Number(actionEl.dataset.index));
    });
}

const matchRatingGuide = {
    1: {
        label: 'Katastrofe',
        description: 'Ødela mer enn hen bidro'
    },
    2: {
        label: 'Svært svak',
        description: 'Store feil, lite positivt'
    },
    3: {
        label: 'Dårlig kamp',
        description: 'Mer minus enn pluss for posisjonen'
    },
    4: {
        label: 'Under pari',
        description: 'Greit, men leverte ikke det posisjonen krever'
    },
    5: {
        label: 'Som forventet',
        description: 'Nøytral, gjorde det posisjonen krever'
    },
    6: {
        label: 'Solid pluss',
        description: 'Noen gode aksjoner utover det pos. krever'
    },
    7: {
        label: 'Sterk kamp',
        description: 'Tydelig over posisjonens krav, merket for laget'
    },
    8: {
        label: 'Fremragende',
        description: 'Blant de beste — kampen ble bedre med hen'
    },
    9: {
        label: 'Eksepsjonelt',
        description: 'Nesten alt satt, avgjorde retningen'
    },
    10: {
        label: 'Enestående',
        description: 'Sesongnivå — den kampen man husker'
    }
};

function getMatchRatingGuideEntry(value) {
    const entry = matchRatingGuide[Number(value)];
    if (!entry) return null;
    const points = typeof window.getPlayerRatingBonusPoints === 'function'
        ? window.getPlayerRatingBonusPoints(value)
        : 0;
    return { ...entry, points };
}

function formatMatchRatingPointsLabel(points) {
    const value = Number(points) || 0;
    if (value > 0) return `+${value}`;
    return String(value);
}

function buildMatchStatLabel(text) {
    return `<span class="match-stat-label" aria-hidden="true">${escapeMatchHtml(text)}</span>`;
}

const MATCH_RATING_COMMENT_EMPTY = 'Ingen børskommentar registrert';

function getMatchRatingCommentText(rating, isBenchOnly) {
    if (isBenchOnly) return 'Benk hele kampen';
    const entry = getMatchRatingGuideEntry(rating);
    if (!entry) return MATCH_RATING_COMMENT_EMPTY;
    return entry.description;
}

function syncMatchPlayerStatHint(row) {
    if (!row) return;
    const wrap = row.querySelector('[data-rating-comment]');
    const textEl = wrap?.querySelector('[data-rating-comment-text]');
    if (!wrap || !textEl) return;

    const select = row.querySelector('.player-rating-select');
    const rating = Number(select?.value) || 0;
    const isBenchOnly = row.classList.contains('is-bench-only')
        || row.querySelector('.player-bench-btn')?.getAttribute('data-active') === 'true';
    const text = getMatchRatingCommentText(rating, isBenchOnly);
    const isEmpty = !isBenchOnly && rating === 0;

    textEl.textContent = text;
    wrap.classList.toggle('is-empty', isEmpty);
}

function buildMatchRatingCommentHtml(rating = 0, isBenchOnly = false) {
    const text = getMatchRatingCommentText(rating, isBenchOnly);
    const isEmpty = !isBenchOnly && !(Number(rating) > 0);
    return `
        <div class="match-rating-comment${isEmpty ? ' is-empty' : ''}" data-rating-comment>
            <div class="match-rating-comment-bar" aria-live="polite">
                <span class="match-rating-comment-icon" aria-hidden="true">
                    <i class="fa-solid fa-comment-dots"></i>
                </span>
                <span class="match-rating-comment-text" data-rating-comment-text>${escapeMatchHtml(text)}</span>
            </div>
        </div>
    `;
}

function buildMatchRatingTooltipHtml(selectedRating) {
    return `
        <div class="match-rating-tooltip" role="tooltip">
            <div class="match-rating-tooltip-title">Spillerbørs</div>
            <p class="match-rating-tooltip-lead">Gjelder posisjonens oppgaver, ikke forventninger til personen. 5 = nøytral. Trinnene gir ±5, ±4, ±3, ±2 og ±1 kamppoeng.</p>
            <div class="match-rating-tooltip-list">
                ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(value => {
                    const entry = getMatchRatingGuideEntry(value);
                    const pointsLabel = formatMatchRatingPointsLabel(entry.points);
                    return `
                        <button
                            type="button"
                            class="match-rating-tooltip-row ${Number(selectedRating) === value ? 'is-selected' : ''}"
                            data-match-stat-action="rating-guide-select"
                            data-rating="${value}"
                        >
                            <span class="match-rating-tooltip-score">${value}</span>
                            <span class="match-rating-tooltip-copy">
                                <strong>${escapeMatchHtml(entry.label)}</strong>
                                <span>${escapeMatchHtml(entry.description)}</span>
                            </span>
                            <span class="match-rating-tooltip-points">${escapeMatchHtml(pointsLabel)}</span>
                        </button>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

function renderMatchTeamHtml(team) {
    const logoHtml = typeof window.buildClubLogoImgHtml === 'function'
        ? window.buildClubLogoImgHtml(team.name, 'match-detail-crest-logo')
        : '';
    const crestClass = [
        'match-detail-crest',
        team.isBsk ? '' : 'match-detail-crest-opponent',
        logoHtml ? 'match-detail-crest-has-logo' : ''
    ].filter(Boolean).join(' ');
    const iconClass = team.isBsk ? 'fa-shield-halved' : 'fa-shield';

    return `
        <div class="match-detail-team">
            <div class="${crestClass}">
                ${logoHtml || `<i class="fa-solid ${iconClass}"></i>`}
            </div>
            <span class="match-detail-team-name">${escapeMatchHtml(team.name)}</span>
        </div>
    `;
}

function getMatchFixturePresentation(match) {
    const dateValue = new Date(match.date);
    const hasDate = !Number.isNaN(dateValue.getTime());
    const day = hasDate ? dateValue.toLocaleDateString('no-NO', { day: '2-digit' }) : '--';
    const month = hasDate
        ? dateValue.toLocaleDateString('no-NO', { month: 'short' }).replace('.', '').toUpperCase()
        : '---';
    const weekday = hasDate
        ? dateValue.toLocaleDateString('no-NO', { weekday: 'short' }).replace('.', '')
        : '';
    const monthKey = hasDate
        ? dateValue.toLocaleDateString('no-NO', { month: 'long', year: 'numeric' })
        : 'Ukjent dato';
    const monthLabel = monthKey.charAt(0).toUpperCase() + monthKey.slice(1);
    const monthNameKey = hasDate
        ? dateValue.toLocaleDateString('no-NO', { month: 'long' })
        : 'Ukjent dato';
    const monthNameLabel = monthNameKey.charAt(0).toUpperCase() + monthNameKey.slice(1);
    const parsedScore = typeof window.getMatchRegularScore === 'function'
        ? window.getMatchRegularScore(match)
        : (match.result ? parseScore(match.result) : null);
    const displayedResult = match.result
        ? (typeof window.formatMatchResultForDisplay === 'function'
            ? window.formatMatchResultForDisplay(match)
            : match.result)
        : '-';

    const resultTone = typeof window.getMatchResultTone === 'function'
        ? window.getMatchResultTone(match)
        : (() => {
            if (!parsedScore) return '';
            if (parsedScore.bsk > parsedScore.opponent) return 'is-win';
            if (parsedScore.bsk === parsedScore.opponent) return 'is-draw';
            return 'is-loss';
        })();

    const metaParts = [];
    if (match.matchType) metaParts.push(match.matchType);
    if (match.pitch) metaParts.push(match.pitch);

    return {
        day,
        month,
        weekday,
        monthLabel,
        monthNameLabel,
        meta: metaParts.join(' · '),
        displayedResult,
        resultTone
    };
}

function groupMatchesByMonth(matches, options = {}) {
    const includeYear = options.includeYear !== false;
    const groups = [];

    matches.forEach(match => {
        const presentation = getMatchFixturePresentation(match);
        const monthLabel = includeYear ? presentation.monthLabel : presentation.monthNameLabel;

        if (!groups.length || groups[groups.length - 1].monthLabel !== monthLabel) {
            groups.push({ monthLabel, matches: [] });
        }

        groups[groups.length - 1].matches.push(match);
    });

    return groups;
}

function getMatchListYear(match) {
    const dateValue = new Date(match?.date);
    if (Number.isNaN(dateValue.getTime())) return null;
    return dateValue.getFullYear();
}

function partitionPastMatchesForArchive(matches) {
    const currentYear = new Date().getFullYear();
    const currentYearMatches = [];
    const olderByYear = new Map();

    matches.forEach(match => {
        const year = getMatchListYear(match);
        if (year == null || year >= currentYear) {
            currentYearMatches.push(match);
            return;
        }
        if (!olderByYear.has(year)) olderByYear.set(year, []);
        olderByYear.get(year).push(match);
    });

    const olderYears = [...olderByYear.keys()]
        .sort((a, b) => b - a)
        .map(year => ({ year, matches: olderByYear.get(year) }));

    return { currentYearMatches, olderYears };
}

function isPastMatchYearOpen(year) {
    return Boolean((window.openPastMatchYears || {})[String(year)]);
}

function togglePastMatchYearGroup(actionEl) {
    const year = actionEl?.dataset.matchYear;
    if (!year) return;

    const groups = document.querySelectorAll(`.match-fixture-year-group[data-match-year="${CSS.escape(String(year))}"]`);
    const nextOpen = actionEl.closest('.match-fixture-year-group')?.classList.contains('is-collapsed') ?? true;

    window.openPastMatchYears = window.openPastMatchYears || {};
    if (nextOpen) window.openPastMatchYears[year] = true;
    else delete window.openPastMatchYears[year];

    groups.forEach(group => {
        group.classList.toggle('is-collapsed', !nextOpen);
        const toggle = group.querySelector('[data-match-action="toggle-past-year"]');
        if (!toggle) return;
        toggle.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        toggle.setAttribute(
            'aria-label',
            nextOpen
                ? (toggle.dataset.hideLabel || `Skjul kamper fra ${year}`)
                : (toggle.dataset.showLabel || `Vis kamper fra ${year}`)
        );
    });
}

function buildMatchFixtureGroupsHtml(matches, options = {}) {
    const { isUpcoming = true, includeYearInMonthLabel = true } = options;
    return groupMatchesByMonth(matches, { includeYear: includeYearInMonthLabel }).map(group => {
        const count = group.matches.length;
        const countLabel = count === 1 ? '1 kamp' : `${count} kamper`;
        return `
        <section class="match-fixture-group">
            <header class="match-fixture-month match-phase-heading">
                <span class="match-phase-banner">
                    <span class="match-phase-plate">
                        <span class="match-phase-heading-label">
                            <span class="match-fixture-month-label">${escapeMatchHtml(group.monthLabel)}</span>
                            <span class="match-fixture-month-count" aria-label="${escapeMatchHtml(countLabel)}">${count}</span>
                        </span>
                    </span>
                </span>
            </header>
            <div class="match-fixture-group-rows">
                ${group.matches.map(match => buildMatchFixtureRowHtml(match, { isUpcoming })).join('')}
            </div>
        </section>
    `;
    }).join('');
}

function buildPastYearArchiveHtml(yearGroup) {
    const year = yearGroup.year;
    const isOpen = isPastMatchYearOpen(year);
    const count = yearGroup.matches.length;
    const showLabel = `Vis kamper fra ${year}`;
    const hideLabel = `Skjul kamper fra ${year}`;

    return `
        <section class="match-fixture-year-group ${isOpen ? '' : 'is-collapsed'}" data-match-year="${year}">
            <button
                type="button"
                class="match-fixture-year-toggle"
                data-match-action="toggle-past-year"
                data-match-year="${year}"
                aria-expanded="${isOpen ? 'true' : 'false'}"
                aria-label="${isOpen ? hideLabel : showLabel}"
                data-show-label="${showLabel}"
                data-hide-label="${hideLabel}"
            >
                <span class="match-fixture-year-label">${year}</span>
                <span class="match-fixture-year-count">${count}</span>
                <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
            </button>
            <div class="match-fixture-year-content">
                ${buildMatchFixtureGroupsHtml(yearGroup.matches, { isUpcoming: false, includeYearInMonthLabel: false })}
            </div>
        </section>
    `;
}

const MATCH_LIST_TYPE_KEYS = ['Serie', 'Cup', 'Treningskamp'];

function getMatchListTypeFilters() {
    const stored = window.matchListTypeFilters;
    const filters = { Serie: true, Cup: true, Treningskamp: true };
    if (stored && typeof stored === 'object') {
        MATCH_LIST_TYPE_KEYS.forEach((type) => {
            if (typeof stored[type] === 'boolean') filters[type] = stored[type];
        });
    }
    if (!MATCH_LIST_TYPE_KEYS.some((type) => filters[type])) {
        MATCH_LIST_TYPE_KEYS.forEach((type) => { filters[type] = true; });
    }
    window.matchListTypeFilters = filters;
    return filters;
}

function matchListTypeKey(match) {
    const type = String(match?.matchType || '').trim();
    if (type === 'Cup' || type === 'Treningskamp') return type;
    return 'Serie';
}

function matchPassesListTypeFilter(match, filters) {
    return Boolean(filters[matchListTypeKey(match)]);
}

function bindMatchTypeFilterEvents() {
    const root = document.getElementById('view-kamper');
    if (!root || root.dataset.typeFilterBound === 'true') return;
    root.dataset.typeFilterBound = 'true';
    root.addEventListener('click', (event) => {
        const button = event.target.closest('[data-match-type-filter]');
        if (!button || !root.contains(button)) return;
        event.preventDefault();
        toggleMatchListTypeFilter(button.dataset.matchTypeFilter);
    });
}

function syncMatchListTypeFilterChrome() {
    const filters = getMatchListTypeFilters();
    document.querySelectorAll('#view-kamper [data-match-type-filter]').forEach((button) => {
        const active = Boolean(filters[button.dataset.matchTypeFilter]);
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
}

function toggleMatchListTypeFilter(type) {
    if (!MATCH_LIST_TYPE_KEYS.includes(type)) return;
    const filters = { ...getMatchListTypeFilters() };
    const nextOn = !filters[type];
    if (!nextOn && MATCH_LIST_TYPE_KEYS.filter((key) => filters[key]).length <= 1) return;
    filters[type] = nextOn;
    window.matchListTypeFilters = filters;
    applyFilters();
}

function applyFilters() {
    bindMatchListEvents();
    bindMatchTypeFilterEvents();

    const listContainer = document.getElementById('matchListContainer');
    const upcomingContainer = document.getElementById('matchListUpcomingContainer');
    const pastContainer = document.getElementById('matchListPastContainer');
    if (!listContainer && !upcomingContainer && !pastContainer) return;

    if (listContainer) listContainer.innerHTML = '';
    if (upcomingContainer) upcomingContainer.innerHTML = '';
    if (pastContainer) pastContainer.innerHTML = '';

    const matches = Array.isArray(window.activeMatches) ? window.activeMatches : [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const datedMatches = matches.filter(m => Boolean(m.date));
    const typeFilters = getMatchListTypeFilters();
    syncMatchListTypeFilterChrome();

    const isUpcomingDate = (match) => {
        const matchDate = new Date(match.date);
        matchDate.setHours(0, 0, 0, 0);
        return matchDate >= today;
    };
    const upcomingAll = datedMatches.filter(isUpcomingDate);
    const pastAll = datedMatches.filter(match => !isUpcomingDate(match));
    const upcomingMatches = upcomingAll
        .filter(match => matchPassesListTypeFilter(match, typeFilters))
        .sort((a, b) => new Date(a.date) - new Date(b.date));
    const pastMatches = pastAll
        .filter(match => matchPassesListTypeFilter(match, typeFilters))
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    const upcomingHiddenByType = upcomingAll.length > 0 && upcomingMatches.length === 0;
    const pastHiddenByType = pastAll.length > 0 && pastMatches.length === 0;
    const typeEmptyTitle = 'Ingen kamper i filteret';
    const typeEmptyText = 'Slå på Serie, Cup eller Trening for å se dem.';

    if (window.matchListTimeFilterUserChosen !== true) {
        const hasAnyMatches = upcomingMatches.length > 0 || pastMatches.length > 0;
        const shouldChooseStartView = window.matchListTimeFilterDecided !== true
            || (window.matchListTimeFilterDecidedEmpty === true && hasAnyMatches);
        if (shouldChooseStartView) {
            window.activeTimeFilter = upcomingMatches.length > 0 || pastMatches.length === 0
                ? 'kommende'
                : 'tidligere';
            window.matchListTimeFilterDecided = true;
            window.matchListTimeFilterDecidedEmpty = !hasAnyMatches;
        }
    }

    const currentTimeFilter = window.activeTimeFilter === 'tidligere' ? 'tidligere' : 'kommende';
    syncMatchListTimeFilterChrome(currentTimeFilter, upcomingMatches.length, pastMatches.length);
    const filtered = currentTimeFilter === 'kommende' ? upcomingMatches : pastMatches;
    const sortedMatches = [...filtered].sort((a, b) =>
        currentTimeFilter === 'kommende' ? new Date(a.date) - new Date(b.date) : new Date(b.date) - new Date(a.date)
    );

    updateMatchListCount('matchListUpcomingCount', upcomingMatches.length);
    updateMatchListCount('matchListPastCount', pastMatches.length);

    const historyFocus = upcomingMatches.length === 0 && pastMatches.length > 0;
    const desktopColumns = document.getElementById('matchListDesktopColumns');
    if (desktopColumns) desktopColumns.classList.toggle('is-history-focus', historyFocus);

    renderMatchListIntoContainer(upcomingContainer, upcomingMatches, {
        isUpcoming: true,
        emptyTitle: upcomingHiddenByType ? typeEmptyTitle : 'Ingen kommende kamper',
        emptyText: upcomingHiddenByType ? typeEmptyText : 'Legg til en kamp for å komme i gang.',
        showAddCta: !upcomingHiddenByType,
        compactEmpty: historyFocus
    });
    renderMatchListIntoContainer(pastContainer, pastMatches, {
        isUpcoming: false,
        archiveOlderYears: true,
        emptyTitle: pastHiddenByType ? typeEmptyTitle : 'Ingen tidligere kamper',
        emptyText: pastHiddenByType ? typeEmptyText : 'Resultater vises her når kamper er spilt.',
        showAddCta: false
    });

    const isUpcoming = currentTimeFilter === 'kommende';
    const mobileHiddenByType = isUpcoming ? upcomingHiddenByType : pastHiddenByType;
    renderMatchListIntoContainer(listContainer, sortedMatches, {
        isUpcoming,
        archiveOlderYears: !isUpcoming,
        emptyTitle: mobileHiddenByType
            ? typeEmptyTitle
            : (isUpcoming ? 'Ingen kommende kamper' : 'Ingen tidligere kamper'),
        emptyText: mobileHiddenByType
            ? typeEmptyText
            : (isUpcoming
                ? 'Legg til en kamp for å komme i gang.'
                : 'Resultater vises her når kamper er spilt.'),
        showAddCta: isUpcoming && !mobileHiddenByType
    });
}

function updateMatchListCount(elementId, count) {
    const element = document.getElementById(elementId);
    if (!element) return;

    if (element.classList.contains('match-list-count-badge')) {
        element.textContent = String(count);
        element.setAttribute('aria-label', count === 1 ? '1 kamp' : `${count} kamper`);
        return;
    }

    element.textContent = count === 1 ? '1 kamp' : `${count} kamper`;
}

function renderMatchListIntoContainer(container, matches, options = {}) {
    if (!container) return;

    const {
        isUpcoming = true,
        showEmpty = true,
        archiveOlderYears = false,
        emptyTitle = 'Ingen kamper funnet',
        emptyText = 'Legg til en kamp for å komme i gang.',
        showAddCta = false,
        compactEmpty = false
    } = options;

    if (!matches.length) {
        container.innerHTML = showEmpty
            ? buildMatchListEmptyHtml(emptyTitle, emptyText, { showAddCta, compact: compactEmpty })
            : '';
        return;
    }

    if (archiveOlderYears) {
        const { currentYearMatches, olderYears } = partitionPastMatchesForArchive(matches);
        const currentHtml = currentYearMatches.length
            ? buildMatchFixtureGroupsHtml(currentYearMatches, { isUpcoming: false, includeYearInMonthLabel: true })
            : '';
        const archiveHtml = olderYears.map(yearGroup => buildPastYearArchiveHtml(yearGroup)).join('');
        container.innerHTML = `${currentHtml}${archiveHtml}`;
        return;
    }

    container.innerHTML = buildMatchFixtureGroupsHtml(matches, { isUpcoming, includeYearInMonthLabel: true });
}

function normalizeOpponentName(name) {
    return String(name || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/æ/g, 'ae')
        .replace(/ø/g, 'o')
        .replace(/å/g, 'a')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

function getMatchTimestamp(match) {
    const date = String(match?.date || '').trim();
    if (!date) return 0;
    const time = String(match?.time || '00:00').trim() || '00:00';
    const timestamp = new Date(`${date}T${time}`).getTime();
    return Number.isNaN(timestamp) ? 0 : timestamp;
}

function getMatchesAgainstOpponent(currentMatch, { includeCurrent = false, playedOnly = false } = {}) {
    const opponentKey = normalizeOpponentName(currentMatch?.opponent);
    if (!opponentKey) return [];

    const currentGroup = currentMatch?.matchGroup || '';

    return (window.activeMatches || [])
        .filter(match => {
            if (!match) return false;
            if (!includeCurrent && match.id === currentMatch.id) return false;
            if (normalizeOpponentName(match.opponent) !== opponentKey) return false;
            if (currentGroup && match.matchGroup && match.matchGroup !== currentGroup) return false;
            if (playedOnly) return Boolean(parseScore(match.result));
            return true;
        })
        .sort((a, b) => getMatchTimestamp(b) - getMatchTimestamp(a));
}

function getOpponentRecordMatches(currentMatch) {
    return getMatchesAgainstOpponent(currentMatch, { includeCurrent: true, playedOnly: true });
}

function getOpponentHistoryRecord(matches) {
    return matches.reduce((record, match) => {
        const regularScore = typeof window.getMatchRegularScore === 'function'
            ? window.getMatchRegularScore(match)
            : (match.result ? parseScore(match.result) : null);
        const outcomeScore = typeof window.getMatchOutcomeScore === 'function'
            ? window.getMatchOutcomeScore(match)
            : regularScore;
        if (!regularScore || !outcomeScore) {
            record.unknown += 1;
            return record;
        }
        record.goalsFor += regularScore.bsk;
        record.goalsAgainst += regularScore.opponent;
        if (outcomeScore.bsk > outcomeScore.opponent) record.wins += 1;
        else if (outcomeScore.bsk === outcomeScore.opponent) record.draws += 1;
        else record.losses += 1;
        return record;
    }, { wins: 0, draws: 0, losses: 0, unknown: 0, goalsFor: 0, goalsAgainst: 0 });
}
window.getOpponentRecordMatches = getOpponentRecordMatches;
window.getOpponentHistoryRecord = getOpponentHistoryRecord;

function buildMatchOpponentHistoryRowHtml(match, currentMatchId) {
    const data = getMatchFixturePresentation(match);
    const venue = getMatchVenue(match);
    const venueLabel = venue === 'Hjemme' ? 'Hjemme' : 'Borte';
    const parsedScore = typeof window.getMatchRegularScore === 'function'
        ? window.getMatchRegularScore(match)
        : (match.result ? parseScore(match.result) : null);
    const resultLabel = parsedScore
        ? (typeof window.formatMatchResultForDisplay === 'function'
            ? window.formatMatchResultForDisplay(match)
            : `${parsedScore.bsk}-${parsedScore.opponent}`)
        : (match.result || 'Ikke spilt');
    const year = Number.isNaN(new Date(match.date).getTime())
        ? ''
        : new Date(match.date).getFullYear();
    const isCurrent = match.id === currentMatchId;
    const clickAttrs = `data-match-action="open-details" data-match-id="${escapeMatchHtml(match.id)}" role="button" tabindex="0"`;
    const whereParts = [venueLabel, match.pitch].filter(Boolean);
    const metaParts = [match.matchType, isCurrent ? 'Denne kampen' : ''].filter(Boolean);

    return `
        <article class="match-fixture-row dashboard-click-card ${data.resultTone}${isCurrent ? ' is-current' : ''}" ${clickAttrs}>
            <div class="match-fixture-date" aria-hidden="true">
                <span class="match-fixture-date-day">${escapeMatchHtml(data.day)}</span>
                <span class="match-fixture-date-month">${escapeMatchHtml(data.month)}</span>
            </div>

            <div class="match-fixture-main">
                <span class="match-fixture-weekday">${escapeMatchHtml([data.weekday, year].filter(Boolean).join(' · '))}</span>
                <span class="match-fixture-opponent">${escapeMatchHtml(whereParts.join(' · ') || 'Sted ikke satt')}</span>
                ${metaParts.length ? `<span class="match-fixture-meta">${escapeMatchHtml(metaParts.join(' · '))}</span>` : ''}
            </div>

            <div class="match-fixture-side">
                <span class="match-fixture-side-value">${escapeMatchHtml(resultLabel)}</span>
            </div>

            <div class="match-fixture-chevron" aria-hidden="true">
                <i class="fa-solid fa-chevron-right"></i>
            </div>
        </article>
    `;
}

function buildMatchOpponentInfoBodyHtml(match) {
    const opponentMatches = getMatchesAgainstOpponent(match, { includeCurrent: true });
    const record = getOpponentHistoryRecord(getOpponentRecordMatches(match));
    const opponentName = match.opponent || 'motstanderen';

    if (!opponentMatches.length) {
        return `
            <div class="match-opponent-info-empty">
                <i class="fa-solid fa-shield" aria-hidden="true"></i>
                <p>Ingen kamper mot ${escapeMatchHtml(opponentName)}.</p>
            </div>
        `;
    }

    return `
        <div class="match-opponent-info-record" aria-label="${record.wins} seire, ${record.draws} uavgjort, ${record.losses} tap, ${record.goalsFor}-${record.goalsAgainst} i mål totalt">
            <div class="match-opponent-info-record-item is-win">
                <strong>${record.wins}</strong>
                <span>Seire</span>
            </div>
            <div class="match-opponent-info-record-item is-draw">
                <strong>${record.draws}</strong>
                <span>Uavgjort</span>
            </div>
            <div class="match-opponent-info-record-item is-loss">
                <strong>${record.losses}</strong>
                <span>Tap</span>
            </div>
            <div class="match-opponent-info-record-item is-goals">
                <strong>
                    <span class="match-opponent-info-goals-for">${record.goalsFor}</span><span class="match-opponent-info-goals-sep">-</span><span class="match-opponent-info-goals-against">${record.goalsAgainst}</span>
                </strong>
                <span>Mål</span>
            </div>
        </div>
        <div class="match-opponent-info-list">
            ${opponentMatches.map(item => buildMatchOpponentHistoryRowHtml(item, match.id)).join('')}
        </div>
    `;
}

function buildMatchListEmptyHtml(title, text, options = {}) {
    const { showAddCta = false, compact = false } = options;
    const ctaHtml = showAddCta
        ? `
            <button
                type="button"
                class="bsk-btn bsk-btn-chip match-list-add-btn match-list-empty-cta"
                onclick="window.openActivityModal('Kamp')"
                title="Legg til kamp"
                aria-label="Legg til kamp"
            >
                <i class="fa-solid fa-plus" aria-hidden="true"></i>
                <span>Legg til kamp</span>
            </button>
        `
        : '';

    return `
        <div class="match-list-empty match-list-column-empty${compact ? ' is-compact' : ''}">
            <div class="match-list-empty-icon">
                <i class="fa-solid fa-futbol"></i>
            </div>
            <p class="match-list-empty-title">${escapeMatchHtml(title)}</p>
            <p class="match-list-empty-text">${escapeMatchHtml(text)}</p>
            ${ctaHtml}
        </div>
    `;
}

function buildMatchFixtureRowHtml(match, options = {}) {
    const { isUpcoming = true } = options;
    const data = getMatchFixturePresentation(match);
    const opponentLogoHtml = typeof window.buildClubLogoImgHtml === 'function'
        ? window.buildClubLogoImgHtml(match.opponent, 'match-fixture-opponent-logo')
        : '';
    const opponentMarkHtml = opponentLogoHtml || `
        <span class="match-fixture-opponent-logo match-fixture-opponent-fallback" aria-hidden="true">
            <i class="fa-solid fa-shield"></i>
        </span>
    `;
    const clickAttrs = `data-match-action="open-details" data-match-id="${escapeMatchHtml(match.id)}" role="button" tabindex="0"`;
    const sideValue = isUpcoming
        ? (match.time || '--:--')
        : data.displayedResult;
    const sideLabel = isUpcoming ? 'Avspark' : '';
    const chipDay = String(data.day || '').replace(/\./g, '').replace(/^0(?=\d)/, '');
    const chipMonth = String(data.month || '').replace(/\./g, '').slice(0, 3);
    const weekday = String(data.weekday || '').replace(/\./g, '');
    const venue = typeof getMatchVenue === 'function' ? getMatchVenue(match) : (match.venue === 'Hjemme' ? 'Hjemme' : 'Borte');
    const metaText = [venue === 'Borte' ? 'Borte' : '', data.meta].filter(Boolean).join(' · ');
    return `
        <article class="match-fixture-row dashboard-click-card ${data.resultTone}" ${clickAttrs}>
            <div class="match-fixture-date" aria-hidden="true">
                <span class="match-fixture-date-day">${escapeMatchHtml(chipDay)}</span>
                <span class="match-fixture-date-month">${escapeMatchHtml(chipMonth)}</span>
            </div>

            <div class="match-fixture-main">
                <span class="match-fixture-opponent-line">
                    ${opponentMarkHtml}
                    <span class="match-fixture-opponent">${escapeMatchHtml(match.opponent)}</span>
                </span>
                <span class="match-fixture-meta">
                    ${weekday ? `<span class="match-fixture-weekday">${escapeMatchHtml(weekday)}</span>` : ''}
                    ${metaText ? `<span class="match-fixture-meta-text">${escapeMatchHtml(metaText)}</span>` : ''}
                </span>
            </div>

            <div class="match-fixture-side">
                <span class="match-fixture-side-value">${escapeMatchHtml(sideValue)}</span>
                ${sideLabel ? `<span class="match-fixture-side-label">${sideLabel}</span>` : ''}
            </div>

            <div class="match-fixture-chevron" aria-hidden="true">
                <i class="fa-solid fa-chevron-right"></i>
            </div>
        </article>
    `;
}

function getMatchCardPresentation(match) {
    const dateValue = new Date(match.date);
    /* Battle-kort: bare dato (uten ukedag). */
    const dateFormatted = Number.isNaN(dateValue.getTime())
        ? 'Dato ikke satt'
        : dateValue.toLocaleDateString('no-NO', {
            day: '2-digit',
            month: '2-digit',
            year: '2-digit'
        });
    const dateLabel = dateFormatted.charAt(0).toUpperCase() + dateFormatted.slice(1);
    const matchTypeLabel = match.matchType || 'Kamp';
    const venue = getMatchVenue(match);
    const parsedScore = typeof window.getMatchRegularScore === 'function'
        ? window.getMatchRegularScore(match)
        : (match.result ? parseScore(match.result) : null);
    const centerValue = match.result
        ? formatMatchResultForDisplay(match)
        : (match.time || '--:--');
    const centerLabel = match.result
        ? (match.penaltyResult
            ? 'Etter straffespark'
            : (match.time ? `Kl. ${match.time}` : 'Sluttresultat'))
        : 'Kampstart';
    const durationLabel = match.duration || '90 min';
    const attendanceStats = typeof window.getAttendancePresenceStats === 'function'
        ? window.getAttendancePresenceStats(match)
        : { presentCount: 0, squadSize: 0, isRegistered: false };
    const attendanceLabel = typeof window.formatAttendancePresenceLabel === 'function'
        ? window.formatAttendancePresenceLabel(match)
        : '';

    let resultTone = typeof window.getMatchResultTone === 'function'
        ? window.getMatchResultTone(match)
        : '';

    if (!resultTone && parsedScore) {
        if (parsedScore.bsk > parsedScore.opponent) resultTone = 'is-win';
        else if (parsedScore.bsk === parsedScore.opponent) resultTone = 'is-draw';
        else resultTone = 'is-loss';
    }

    return {
        dateLabel,
        matchTypeLabel,
        centerValue,
        centerLabel,
        durationLabel,
        attendingCount: attendanceStats.presentCount,
        attendanceLabel,
        attendanceStats,
        resultTone
    };
}

function getMatchScoreParts(match) {
    const parsed = match?.result ? parseScore(match.result) : null;
    return {
        bsk: parsed ? parsed.bsk : 0,
        opponent: parsed ? parsed.opponent : 0
    };
}

function buildMatchResultString(bskGoals, opponentGoals) {
    const bsk = Math.max(0, Number(bskGoals) || 0);
    const opponent = Math.max(0, Number(opponentGoals) || 0);
    return `${bsk}-${opponent}`;
}

function collectMatchStatsBenchOnlyFromForm() {
    const benchOnly = {};
    document.querySelectorAll('.player-bench-btn').forEach(btn => {
        const playerKey = window.getPlayerStorageKey(window.getPlayerRefFromElement(btn));
        if (!playerKey) return;
        benchOnly[playerKey] = btn.getAttribute('data-active') === 'true';
    });
    return benchOnly;
}

function getMatchBskGoalsFromStatsForm() {
    const benchOnly = collectMatchStatsBenchOnlyFromForm();
    let total = 0;
    document.querySelectorAll('.player-goals-input').forEach(input => {
        const playerKey = window.getPlayerStorageKey(window.getPlayerRefFromElement(input));
        if (!playerKey || benchOnly[playerKey] === true) return;
        total += parseInt(input.value, 10) || 0;
    });
    return total;
}

function getMatchStatsOpponentGoalsFromForm(match) {
    const input = document.getElementById('match-stats-opponent-goals');
    if (input) {
        const val = parseInt(input.value, 10);
        if (!Number.isNaN(val) && val >= 0) return val;
    }
    return getMatchScoreParts(match).opponent;
}

function getMatchPenaltyScoreParts(match) {
    const parsed = match?.penaltyResult ? parseScore(match.penaltyResult) : null;
    return {
        bsk: parsed ? parsed.bsk : 0,
        opponent: parsed ? parsed.opponent : 0
    };
}

function getPenaltyResultFromStatsForm() {
    const enabled = document.getElementById('match-stats-penalties-enabled')?.checked;
    if (!enabled) return '';

    const bsk = parseInt(document.getElementById('match-stats-penalty-bsk')?.value, 10);
    const opponent = parseInt(document.getElementById('match-stats-penalty-opponent')?.value, 10);
    if (Number.isNaN(bsk) || Number.isNaN(opponent) || bsk < 0 || opponent < 0) return '';
    if (bsk === 0 && opponent === 0) return '';
    return buildMatchResultString(bsk, opponent);
}

window.toggleMatchStatsPenaltyFields = function() {
    const enabled = document.getElementById('match-stats-penalties-enabled')?.checked;
    const scores = document.getElementById('match-stats-penalty-scores');
    if (scores) scores.hidden = !enabled;
};

function buildMatchStatsResultScorelineHtml({
    homeName,
    awayName,
    homeScoreHtml,
    awayScoreHtml,
    awayForId = '',
    compact = false
}) {
    const homeLabel = escapeMatchHtml(homeName);
    const awayLabel = escapeMatchHtml(awayName);
    const awayTeamTag = awayForId
        ? `<label class="match-stats-result-team" for="${escapeMatchHtml(awayForId)}" title="${awayLabel}">${awayLabel}</label>`
        : `<span class="match-stats-result-team" title="${awayLabel}">${awayLabel}</span>`;

    return `
        <div class="match-stats-result-scoreline${compact ? ' is-compact' : ''}">
            <div class="match-stats-result-side is-home">
                <span class="match-stats-result-team">${homeLabel}</span>
            </div>
            <div class="match-stats-result-center">
                ${homeScoreHtml}
                <span class="match-stats-result-dash" aria-hidden="true">-</span>
                ${awayScoreHtml}
            </div>
            <div class="match-stats-result-side is-away">
                ${awayTeamTag}
            </div>
        </div>
    `;
}

function buildMatchStatsResultBarHtml(match) {
    const scoreParts = getMatchScoreParts(match);
    const penaltyParts = getMatchPenaltyScoreParts(match);
    const storedScorerSum = Object.values(match?.scorers || {}).reduce((sum, goals) => sum + (Number(goals) || 0), 0);
    const bskGoals = storedScorerSum || scoreParts.bsk;
    const opponentName = (match?.opponent || '').trim() || 'Motstander';
    const opponentLabel = escapeMatchHtml(opponentName);
    const isCupMatch = match?.matchType === 'Cup';
    const penaltiesEnabled = Boolean(match?.penaltyResult);
    const regularHeading = isCupMatch ? 'Sluttresultat' : 'Kampresultat';

    const regularScorelineHtml = buildMatchStatsResultScorelineHtml({
        homeName: 'BSK',
        awayName: opponentName,
        awayForId: 'match-stats-opponent-goals',
        homeScoreHtml: `<output id="match-stats-bsk-goals" class="match-stats-result-score is-home" aria-live="polite">${bskGoals}</output>`,
        awayScoreHtml: `
            <input
                type="number"
                id="match-stats-opponent-goals"
                class="match-stats-result-score match-stats-result-input is-away"
                min="0"
                max="99"
                inputmode="numeric"
                value="${scoreParts.opponent}"
                aria-label="${opponentLabel} mål"
            >
        `
    });

    const penaltySectionHtml = isCupMatch
        ? `
            <div class="match-stats-penalty-section">
                <label class="match-stats-penalty-toggle">
                    <input
                        type="checkbox"
                        id="match-stats-penalties-enabled"
                        ${penaltiesEnabled ? 'checked' : ''}
                        onchange="window.toggleMatchStatsPenaltyFields()"
                    >
                    <span>Avgjort på straffespark</span>
                </label>
                <div class="match-stats-penalty-scores" id="match-stats-penalty-scores" ${penaltiesEnabled ? '' : 'hidden'}>
                    <p class="match-stats-result-heading">Straffespark</p>
                    ${buildMatchStatsResultScorelineHtml({
                        homeName: 'BSK',
                        awayName: opponentName,
                        awayForId: 'match-stats-penalty-opponent',
                        compact: true,
                        homeScoreHtml: `
                            <input
                                type="number"
                                id="match-stats-penalty-bsk"
                                class="match-stats-result-score match-stats-result-input is-home"
                                min="0"
                                max="99"
                                inputmode="numeric"
                                value="${penaltyParts.bsk}"
                                aria-label="BSK straffemål"
                            >
                        `,
                        awayScoreHtml: `
                            <input
                                type="number"
                                id="match-stats-penalty-opponent"
                                class="match-stats-result-score match-stats-result-input is-away"
                                min="0"
                                max="99"
                                inputmode="numeric"
                                value="${penaltyParts.opponent}"
                                aria-label="${opponentLabel} straffemål"
                            >
                        `
                    })}
                    <p class="match-stats-result-hint">I Obos cup avgjøres uavgjort direkte på straffespark</p>
                </div>
            </div>
        `
        : '';

    return `
        <div class="match-stats-result-bar" aria-label="Kampresultat">
            <div class="match-stats-result-board">
                <span class="match-stats-result-gem">${escapeMatchHtml(regularHeading)}</span>
                ${regularScorelineHtml}
                <p class="match-stats-result-hint">BSK-tall summeres fra spillermål</p>
                ${penaltySectionHtml}
            </div>
        </div>
    `;
}

window.updateMatchStatsResultBar = function() {
    const match = (window.activeMatches || []).find(m => m.id === activeDetailsId);
    if (!match) return;

    const bskGoals = getMatchBskGoalsFromStatsForm();
    const bskOutput = document.getElementById('match-stats-bsk-goals');

    if (bskOutput) bskOutput.textContent = String(bskGoals);
};

function getMatchKickoffDate(match) {
    if (!match?.date) return null;
    const kickoff = new Date(match.date);
    if (Number.isNaN(kickoff.getTime())) return null;
    const timeMatch = String(match.time || '').trim().match(/^(\d{1,2}):(\d{2})$/);
    if (timeMatch) {
        kickoff.setHours(Number(timeMatch[1]), Number(timeMatch[2]), 0, 0);
    }
    return kickoff;
}

function getMatchBattleCountdown(match) {
    const kickoff = getMatchKickoffDate(match);
    if (!kickoff) return null;
    const diffMs = kickoff.getTime() - Date.now();
    if (diffMs <= 0) {
        return {
            value: match.time || 'Nå',
            label: 'Kampstart'
        };
    }
    const totalMin = Math.floor(diffMs / 60000);
    const days = Math.floor(totalMin / (60 * 24));
    const hours = Math.floor((totalMin % (60 * 24)) / 60);
    const mins = totalMin % 60;
    if (days >= 1) {
        return { value: `${days}d ${hours}t`, label: 'Til kampstart' };
    }
    if (hours >= 1) {
        return { value: `${hours}t ${mins}m`, label: 'Til kampstart' };
    }
    return { value: `${Math.max(mins, 1)}m`, label: 'Til kampstart' };
}

function isMatchBattleFinished(match) {
    return Boolean(match?.result && String(match.result).includes('-'));
}

function getMatchBattleCenterPresentation(match, data) {
    const presentation = data || getMatchCardPresentation(match);
    const kickoffTime = String(match?.time || '').trim() || '--:--';
    if (isMatchBattleFinished(match)) {
        const fullScore = String(presentation.centerValue || '');
        const penaltySplit = fullScore.match(/^(.*?)\s+(\([^)]*str\.\))$/);
        return {
            finished: true,
            value: penaltySplit ? penaltySplit[1] : fullScore,
            penalty: penaltySplit ? penaltySplit[2] : '',
            label: match?.penaltyResult ? 'Etter straffespark' : 'Slutt',
            kickoffTime,
            countdownLabel: ''
        };
    }
    const countdown = getMatchBattleCountdown(match);
    const countdownLabel = countdown
        ? (countdown.label === 'Kampstart'
            ? 'Kampstart'
            : `Om ${countdown.value}`)
        : presentation.centerLabel;
        return {
            finished: false,
            value: kickoffTime,
            penalty: '',
            label: countdownLabel,
            kickoffTime,
            countdownLabel
        };
}

function getMatchBattleInfoChips(match, data) {
    const venue = typeof getMatchVenue === 'function' ? getMatchVenue(match) : (match?.venue || '');
    const venueLabel = venue === 'Hjemme' ? 'Hjemme' : (venue === 'Borte' ? 'Borte' : '');
    const presenceStats = typeof window.getAttendancePresenceStats === 'function'
        ? window.getAttendancePresenceStats(match)
        : { presentCount: 0, squadSize: 0, isRegistered: false };
    const troppLabel = presenceStats.isRegistered
        ? `${presenceStats.presentCount} tropp`
        : 'Tropp ikke satt';
    const finished = isMatchBattleFinished(match);
    const opponentRecord = finished
        && typeof getOpponentHistoryRecord === 'function'
        && typeof getOpponentRecordMatches === 'function'
        ? getOpponentHistoryRecord(getOpponentRecordMatches(match))
        : null;
    const opponentPlayed = opponentRecord
        ? opponentRecord.wins + opponentRecord.draws + opponentRecord.losses
        : 0;
    const chips = [];
    if (venueLabel) {
        chips.push({
            icon: venueLabel === 'Hjemme' ? 'fa-house' : 'fa-bus',
            text: venueLabel,
            title: 'Spillested'
        });
    }
    chips.push({
        icon: 'fa-location-dot',
        text: match?.pitch || 'Bane ikke satt',
        title: 'Bane'
    });
    chips.push({
        icon: 'fa-users',
        text: troppLabel,
        title: 'Kamptropp',
        primary: true
    });
    if (finished && opponentPlayed > 0) {
        chips.push({
            icon: 'fa-shield-halved',
            text: `${opponentRecord.wins}-${opponentRecord.draws}-${opponentRecord.losses}`,
            title: `Mot ${match?.opponent || 'motstander'}: ${opponentPlayed} kamper`
        });
    }
    return chips;
}

function buildMatchDetailBattleCenterHtml(match, data) {
    const battle = getMatchBattleCenterPresentation(match, data);
    if (battle.finished) {
        return `
            <div class="match-detail-center match-detail-battle-center is-finished">
                <span class="match-detail-time match-detail-battle-score">${escapeMatchHtml(battle.value)}</span>
                <div class="match-detail-battle-subs">
                    ${battle.penalty ? `<span class="match-detail-sub" data-battle-penalty>${escapeMatchHtml(battle.penalty)}</span>` : ''}
                    <span class="match-detail-sub" data-battle-sub>${escapeMatchHtml(battle.label)}</span>
                </div>
            </div>
        `;
    }
    return `
        <div class="match-detail-center match-detail-battle-center is-upcoming">
            <span class="match-detail-battle-vs" aria-hidden="true">VS</span>
            <span class="match-detail-time match-detail-battle-clock" data-battle-kickoff>${escapeMatchHtml(battle.value)}</span>
            <span class="match-detail-sub" data-battle-sub>${escapeMatchHtml(battle.label)}</span>
        </div>
    `;
}

function buildMatchDetailBattleInfoHtml(match, data) {
    const chips = getMatchBattleInfoChips(match, data);
    if (!chips.length) return '';
    return `
        <div class="match-detail-battle-info" data-battle-info>
            ${chips.map(chip => `
                <div class="match-detail-battle-chip${chip.primary ? ' is-primary' : ''}" title="${escapeMatchHtml(chip.title || chip.text)}">
                    <i class="fa-solid ${escapeMatchHtml(chip.icon)}" aria-hidden="true"></i>
                    <span>${escapeMatchHtml(chip.text)}</span>
                </div>
            `).join('')}
        </div>
    `;
}

function syncMatchDetailCardResult(match) {
    const center = document.querySelector('#kampdetaljer-info .match-detail-center');
    if (!center) return;

    const data = getMatchCardPresentation(match);
    if (center.classList.contains('match-detail-battle-center')) {
        const battle = getMatchBattleCenterPresentation(match, data);
        center.classList.toggle('is-finished', battle.finished);
        center.classList.toggle('is-upcoming', !battle.finished);
        let vsEl = center.querySelector('.match-detail-battle-vs');
        if (battle.finished) {
            vsEl?.remove();
        } else if (!vsEl) {
            vsEl = document.createElement('span');
            vsEl.className = 'match-detail-battle-vs';
            vsEl.setAttribute('aria-hidden', 'true');
            vsEl.textContent = 'VS';
            center.prepend(vsEl);
        }
        const timeEl = center.querySelector('.match-detail-time');
        const subEl = center.querySelector('[data-battle-sub], .match-detail-sub');
        if (timeEl) {
            timeEl.classList.toggle('match-detail-battle-score', battle.finished);
            timeEl.classList.toggle('match-detail-battle-clock', !battle.finished);
            timeEl.textContent = battle.value;
        }
        if (subEl) subEl.textContent = battle.label;
        let penaltyEl = center.querySelector('[data-battle-penalty]');
        if (battle.penalty) {
            if (!penaltyEl) {
                penaltyEl = document.createElement('span');
                penaltyEl.className = 'match-detail-sub';
                penaltyEl.dataset.battlePenalty = '';
                const subs = center.querySelector('.match-detail-battle-subs') || center;
                if (subEl && subEl.parentElement === subs) subs.insertBefore(penaltyEl, subEl);
                else subs.appendChild(penaltyEl);
            }
            penaltyEl.textContent = battle.penalty;
        } else {
            penaltyEl?.remove();
        }

        const infoHost = document.querySelector('#kampdetaljer-info [data-battle-info]');
        if (infoHost) {
            const next = document.createElement('div');
            next.innerHTML = buildMatchDetailBattleInfoHtml(match, data);
            const nextInfo = next.querySelector('[data-battle-info]');
            if (nextInfo) infoHost.replaceWith(nextInfo);
        }
        return;
    }

    const timeEl = center.querySelector('.match-detail-time');
    const subEl = center.querySelector('.match-detail-sub');
    if (timeEl) timeEl.textContent = data.centerValue;
    if (subEl) subEl.textContent = data.centerLabel;
}

/** Mobile kampdetaljer hero: LUKK back to Kamper list (or previous portal page). */
function buildMatchHeroMobileCloseBarHtml(label = 'Lukk') {
    return `
        <div class="match-hero-mobile-close-bar" data-no-swipe>
            <span class="match-panel-close-bar-balance" aria-hidden="true"></span>
            <button
                type="button"
                class="blknapp match-hero-mobile-close-btn"
                data-match-action="go-back"
                aria-label="${escapeMatchHtml(label)}"
            >LUKK</button>
            <span class="match-panel-close-bar-balance" aria-hidden="true"></span>
        </div>
    `;
}

function buildMatchGameCardTeaserHtml(text) {
    const label = String(text || '').trim();
    if (!label) return '';
    return `<p class="match-game-card-teaser">${escapeMatchHtml(label)}</p>`;
}

function buildMatchPhaseHeadingHtml(phase) {
    const phases = {
        before: { label: 'Før kamp', modifier: 'is-before' },
        after: { label: 'Etter kamp', modifier: 'is-after' },
        more: { label: 'Om motstanderen', modifier: 'is-more' }
    };
    const item = phases[phase];
    if (!item) return '';
    return `
        <h2 class="match-phase-heading ${item.modifier}">
            <span class="match-phase-banner">
                <span class="match-phase-wing is-left" aria-hidden="true"></span>
                <span class="match-phase-wing is-right" aria-hidden="true"></span>
                <span class="match-phase-plate">
                    <span class="match-phase-heading-label">${item.label}</span>
                </span>
            </span>
        </h2>
    `;
}

function matchHasSavedSpillerbors(match) {
    const ratings = match?.ratings && typeof match.ratings === 'object'
        ? match.ratings
        : null;
    if (!ratings) return false;
    return Object.values(ratings).some((value) => Number(value) > 0);
}

function matchHasEnoughSquadForLineup(match) {
    const players = typeof getMatchDetailAttendingPlayers === 'function'
        ? getMatchDetailAttendingPlayers(match)
        : [];
    return players.length >= 11;
}

function getMatchDetailsDefaultOpenPanel(match) {
    if (!match) return '';
    const isFinished = Boolean(match.result && String(match.result).includes('-'));
    if (isFinished) {
        return matchHasSavedSpillerbors(match) ? 'kampoppsummering' : 'spillerbors';
    }
    return matchHasEnoughSquadForLineup(match) ? 'oppstilling' : 'kamptropp';
}

function applyMatchDetailsDefaultOpenState(match) {
    /* Same smart default on mobile and desktop (e.g. finished → Oppsummering). */
    const panelId = getMatchDetailsDefaultOpenPanel(match);
    window.matchDetailPairPanelState = { kamptropp: false, oppstilling: false };
    if (panelId === 'kamptropp') {
        window.matchDetailPairPanelState.kamptropp = true;
    } else if (panelId === 'oppstilling') {
        window.matchDetailPairPanelState.oppstilling = true;
    }
    window.activeMatchDetailsOpenPanel = panelId || '';
    return panelId || '';
}

function getMatchSummaryPanelTeaserText(match) {
    if (!match) return '';

    if (match.motm) {
        const motmPlayer = typeof window.findPlayerByRef === 'function'
            ? window.findPlayerByRef(match.motm)
            : null;
        const motmName = String(
            motmPlayer?.navn
            || (typeof window.getPlayerNameFromRef === 'function' ? window.getPlayerNameFromRef(match.motm) : '')
            || match.motm
        ).trim();
        if (motmName) return `BB: ${motmName}`;
    }

    const sumStatMap = (map) => {
        if (!map || typeof map !== 'object') return 0;
        return Object.values(map).reduce((sum, value) => sum + (Number(value) || 0), 0);
    };
    const goals = sumStatMap(match.scorers);
    const assists = sumStatMap(match.assists);
    if (goals > 0 || assists > 0) {
        const parts = [];
        if (goals > 0) parts.push(`${goals} mål`);
        if (assists > 0) parts.push(`${assists} ${assists === 1 ? 'assist' : 'assists'}`);
        return parts.join(' · ');
    }

    const result = String(match.result || '').trim();
    if (result) return `Resultat ${result}`;
    return '';
}

function getMatchKamptroppStatusCounts(match) {
    const players = typeof getMatchDetailAttendingPlayers === 'function'
        ? getMatchDetailAttendingPlayers(match)
        : [];
    const counts = { K: 0, F: 0, M: 0, A: 0, total: players.length };
    players.forEach((player) => {
        const category = typeof getMatchDetailSquadPlayerCategory === 'function'
            ? getMatchDetailSquadPlayerCategory(match, player)
            : 'M';
        if (Object.prototype.hasOwnProperty.call(counts, category)) {
            counts[category] += 1;
        } else {
            counts.M += 1;
        }
    });
    return counts;
}

function getMatchKamptroppPanelTeaserText(match) {
    const counts = getMatchKamptroppStatusCounts(match);
    if (!counts.total) return 'Ingen spillere valgt';
    return `${counts.total} · K${counts.K} · F${counts.F} · M${counts.M} · A${counts.A}`;
}

/** Open-panel total chip in topline (collapsed uses teaser instead). */
function buildMatchKamptroppStatusTotalHtml(match) {
    const counts = getMatchKamptroppStatusCounts(match);
    const totalLabel = counts.total === 1 ? '1 spiller' : `${counts.total} spillere`;
    return `
        <span
            class="match-kamptropp-status-total"
            data-kamptropp-status-total
            aria-label="${escapeMatchHtml(totalLabel)}"
        >${counts.total}</span>
    `;
}

function getMatchLineupPanelTeaserText(match) {
    const formation = typeof getMatchGamePlanDraftFormation === 'function'
        ? getMatchGamePlanDraftFormation(match)
        : (match?.formation || '4-2-4');
    const placed = typeof getMatchGamePlanDraftLineupPlayerCount === 'function'
        ? getMatchGamePlanDraftLineupPlayerCount(match)
        : 0;
    const slots = typeof getMatchGamePlanDraftPositionIds === 'function'
        ? getMatchGamePlanDraftPositionIds(match).length
        : 11;
    const slotCount = slots || 11;
    return `${placed}/${slotCount} plassert · ${formation}`;
}

function getMatchGamePlanSetPieceSlotIds(planId) {
    if (planId === 'roller') return matchGamePlanRoleSlots.slice();
    const positions = planId === 'defc' ? matchGamePlanDefCPositions : matchGamePlanOffCPositions;
    return Object.keys(positions);
}

function countMatchGamePlanFilledSlots(match, planId) {
    const slots = getMatchGamePlanSetPieceSlotIds(planId);
    const assignments = typeof getMatchGamePlanSetPieceAssignments === 'function'
        ? getMatchGamePlanSetPieceAssignments(match, planId)
        : {};
    const filled = slots.filter(slot => String(assignments?.[slot] || '').trim()).length;
    return { filled, total: slots.length };
}

function countMatchGamePlanBenchFilled(match) {
    const benchPlayers = typeof getMatchGamePlanBenchPlayers === 'function'
        ? getMatchGamePlanBenchPlayers(match)
        : [];
    const filled = benchPlayers.filter(player => {
        const key = typeof getMatchGamePlanStarterPlayerValue === 'function'
            ? getMatchGamePlanStarterPlayerValue(player)
            : '';
        const assignment = typeof getMatchGamePlanBenchAssignment === 'function'
            ? getMatchGamePlanBenchAssignment(match, key)
            : {};
        return Boolean(assignment?.minute && assignment?.position);
    }).length;
    return { filled, total: benchPlayers.length };
}

function getMatchKampplanPanelTeaserText(match) {
    const notes = typeof getMatchGamePlanNotesText === 'function'
        ? String(getMatchGamePlanNotesText(match) || '').trim()
        : '';
    const offc = countMatchGamePlanFilledSlots(match, 'offc');
    const defc = countMatchGamePlanFilledSlots(match, 'defc');
    const roller = countMatchGamePlanFilledSlots(match, 'roller');
    const bytter = countMatchGamePlanBenchFilled(match);
    const hasNotes = Boolean(notes);
    const hasAssignments = offc.filled > 0
        || defc.filled > 0
        || roller.filled > 0
        || bytter.filled > 0;

    if (!hasNotes && !hasAssignments) return 'Ingen plan satt';

    const parts = [
        `OC ${offc.filled}/${offc.total}`,
        `DC ${defc.filled}/${defc.total}`,
        `Roller ${roller.filled}/${roller.total}`
    ];
    if (bytter.total > 0) parts.push(`Bytter ${bytter.filled}/${bytter.total}`);
    if (hasNotes) parts.push('Notater');
    return parts.join(' · ');
}

function getMatchGamePlanTabBadgeMeta(match, tabId) {
    if (tabId === 'kampplan') {
        const notes = typeof getMatchGamePlanNotesText === 'function'
            ? String(getMatchGamePlanNotesText(match) || '').trim()
            : '';
        return notes ? { text: '✓', complete: true, label: 'Notater lagret' } : null;
    }

    if (tabId !== 'offc' && tabId !== 'defc' && tabId !== 'roller') return null;

    const { filled, total } = countMatchGamePlanFilledSlots(match, tabId);
    if (!filled) return null;
    if (filled >= total) {
        return { text: '✓', complete: true, label: `${filled} av ${total} satt` };
    }
    return { text: String(filled), complete: false, label: `${filled} av ${total} satt` };
}

function buildMatchGamePlanTabBadgeHtml(match, tab) {
    const meta = getMatchGamePlanTabBadgeMeta(match, tab.id);
    if (!meta) return '';
    return `<span class="match-game-plan-tab-badge ${meta.complete ? 'is-complete' : ''}" title="${escapeMatchHtml(meta.label)}" aria-hidden="true">${escapeMatchHtml(meta.text)}</span>`;
}

function syncMatchGamePlanTabBadges(match) {
    if (!match) return;
    document.querySelectorAll('.match-game-plan-tab[data-game-plan-tab]').forEach(btn => {
        const tabId = btn.dataset.gamePlanTab;
        const tab = matchGamePlanTabs.find(item => item.id === tabId);
        if (!tab) return;

        const meta = getMatchGamePlanTabBadgeMeta(match, tabId);
        let badge = btn.querySelector('.match-game-plan-tab-badge');
        if (!meta) {
            badge?.remove();
            btn.setAttribute('aria-label', tab.label);
            return;
        }

        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'match-game-plan-tab-badge';
            badge.setAttribute('aria-hidden', 'true');
            btn.appendChild(badge);
        }
        badge.textContent = meta.text;
        badge.classList.toggle('is-complete', meta.complete);
        badge.title = meta.label;
        btn.setAttribute('aria-label', `${tab.label}, ${meta.label}`);
    });
}

function syncMatchKampplanPanelTeaser(match) {
    const panel = document.querySelector('.match-game-plan-panel');
    if (!panel || !match) return;

    const teaser = panel.querySelector('.match-game-card-teaser');
    if (teaser) teaser.textContent = getMatchKampplanPanelTeaserText(match);

    syncMatchGamePlanTabBadges(match);
}
window.syncMatchKampplanPanelTeaser = syncMatchKampplanPanelTeaser;

function getMatchCoachNotesPanelTeaserText(match) {
    const hasPositive = Boolean(String(match?.notes?.positive || '').trim());
    const hasChallenge = Boolean(String(match?.notes?.challenge || '').trim());
    if (hasPositive && hasChallenge) return '2 notater';
    if (hasPositive) return 'Mangler utfordringer';
    if (hasChallenge) return 'Mangler positivt';
    return 'Mangler notater';
}

function getMatchBanetidPanelTeaserText(match) {
    const minutes = match?.minutesPlayed && typeof match.minutesPlayed === 'object'
        ? match.minutesPlayed
        : null;
    if (!minutes) return 'Ikke satt';
    const count = Object.values(minutes).filter((value) => {
        if (value === null || value === undefined || value === '') return false;
        return Number.isFinite(Number(value));
    }).length;
    if (count <= 0) return 'Ikke satt';
    return `${count} med minutter`;
}

function getMatchMotstanderPanelTeaserText(match) {
    if (!match) return 'Ingen tidligere kamper';
    const record = typeof getOpponentHistoryRecord === 'function'
        && typeof getOpponentRecordMatches === 'function'
        ? getOpponentHistoryRecord(getOpponentRecordMatches(match))
        : null;
    if (!record) return 'Ingen tidligere kamper';
    const total = Number(record.wins || 0) + Number(record.draws || 0) + Number(record.losses || 0);
    if (!total) return 'Ingen tidligere kamper';
    return `${record.wins}–${record.draws}–${record.losses} · ${record.goalsFor}-${record.goalsAgainst}`;
}

function getMatchSpillerborsPanelTeaserText(match) {
    const ratings = match?.ratings && typeof match.ratings === 'object'
        ? match.ratings
        : null;
    if (!ratings) return 'Ikke vurdert';
    const values = Object.values(ratings)
        .map((value) => Number(value))
        .filter((value) => Number.isFinite(value) && value > 0);
    if (!values.length) return 'Ikke vurdert';
    const sum = values.reduce((total, value) => total + value, 0);
    const avg = Math.round((sum / values.length) * 10) / 10;
    return `Snitt ${avg.toFixed(1)} · ${values.length} vurdert`;
}

function getMatchHeroDockPanelTeaser(match, panelId) {
    switch (String(panelId || '')) {
        case 'kampoppsummering': return getMatchSummaryPanelTeaserText(match);
        case 'kamptropp': return getMatchKamptroppPanelTeaserText(match);
        case 'oppstilling': return getMatchLineupPanelTeaserText(match);
        case 'kampplan': return getMatchKampplanPanelTeaserText(match);
        case 'spillerbors': return getMatchSpillerborsPanelTeaserText(match);
        case 'trenernotater': return getMatchCoachNotesPanelTeaserText(match);
        case 'bytter': return getMatchBanetidPanelTeaserText(match);
        case 'motstanderinfo': return getMatchMotstanderPanelTeaserText(match);
        default: return '';
    }
}

function getMatchHeroDockInviteCopy(match, panelId, isFinished) {
    const teaser = getMatchHeroDockPanelTeaser(match, panelId);
    const finished = Boolean(isFinished);
    switch (String(panelId || '')) {
        case 'kampoppsummering':
            return { cta: 'Se oppsummering', hint: teaser || 'Scorere, trekk og høydepunkt' };
        case 'spillerbors':
            return {
                cta: finished && matchHasSavedSpillerbors(match) ? 'Se spillerbørs' : 'Gi karakterer',
                hint: teaser || 'Vurder laget etter kampen'
            };
        case 'kamptropp':
            return {
                cta: finished ? 'Se troppen' : 'Sett troppen',
                hint: teaser || 'Hvem er med i troppen'
            };
        case 'oppstilling':
            return {
                cta: finished ? 'Se oppstilling' : 'Sett oppstilling',
                hint: teaser || 'Plasser elleveren'
            };
        case 'kampplan':
            return { cta: 'Åpne kampplan', hint: teaser || 'Faser, roller og plan' };
        case 'trenernotater':
            return { cta: 'Trenernotater', hint: teaser || 'Pluss og utfordringer' };
        case 'bytter':
            return { cta: 'Banetid', hint: teaser || 'Minutter per spiller' };
        case 'motstanderinfo':
            return { cta: 'Motstander', hint: teaser || 'Historikk og tidligere oppgjør' };
        default:
            return { cta: 'Åpne', hint: teaser || '' };
    }
}

function buildMatchDetailHeroNavButtonHtml(match, item, variant = '') {
    if (!match || !item?.id) return '';
    const variantClass = variant ? ` is-${variant}` : '';
    const label = String(item.label || '').trim();
    const shortLabel = String(item.shortLabel || item.label || '').trim();
    const cta = String(item.cta || label).trim();
    const hint = String(item.hint || '').trim();
    const badgeHtml = item.badge
        ? `<span class="match-detail-hero-nav-badge">${escapeMatchHtml(item.badge)}</span>`
        : '';

    if (variant === 'primary') {
        return `
            <button
                type="button"
                class="match-detail-hero-nav-btn${variantClass}"
                data-match-action="open-summary-card"
                data-summary-card="${escapeMatchHtml(item.id)}"
                data-match-id="${escapeMatchHtml(match.id)}"
                title="${escapeMatchHtml(cta)}"
                aria-label="${escapeMatchHtml(cta)}${hint ? `. ${hint}` : ''}"
            >
                <span class="match-detail-hero-nav-cta">
                    <span class="match-detail-hero-nav-cta-kicker">Neste steg</span>
                    <span class="match-detail-hero-nav-label">${escapeMatchHtml(cta)}</span>
                    ${hint ? `<span class="match-detail-hero-nav-hint">${escapeMatchHtml(hint)}</span>` : ''}
                    ${badgeHtml}
                </span>
            </button>
        `;
    }

    /* Orbit / well: circular Clash-style side & flank icons */
    return `
        <button
            type="button"
            class="match-detail-hero-nav-btn${variantClass}"
            data-match-action="open-summary-card"
            data-summary-card="${escapeMatchHtml(item.id)}"
            data-match-id="${escapeMatchHtml(match.id)}"
            title="${escapeMatchHtml(label)}${hint ? ` — ${hint}` : ''}"
            aria-label="${escapeMatchHtml(label)}"
        >
            <span class="match-detail-hero-nav-orbit" aria-hidden="true">
                <i class="fa-solid ${escapeMatchHtml(item.icon)}"></i>
                ${badgeHtml}
            </span>
            <span class="match-detail-hero-nav-label">${escapeMatchHtml(shortLabel)}</span>
        </button>
    `;
}

function getMatchHeroStageCatalog(match) {
    if (!match) return {};
    const isFinished = Boolean(match.result && String(match.result).includes('-'));
    const attendingRefs = typeof window.getMatchParticipantRefs === 'function'
        ? window.getMatchParticipantRefs(match)
        : (typeof window.getAttendingPlayerRefs === 'function'
            ? window.getAttendingPlayerRefs(match.attendance)
            : []);
    const presenceStats = typeof window.getAttendancePresenceStats === 'function'
        ? window.getAttendancePresenceStats(match)
        : { presentCount: attendingRefs.length, isRegistered: false };
    const squadCount = presenceStats.isRegistered
        ? presenceStats.presentCount
        : attendingRefs.length;
    const opponentRecord = typeof getOpponentHistoryRecord === 'function'
        && typeof getOpponentRecordMatches === 'function'
        ? getOpponentHistoryRecord(getOpponentRecordMatches(match))
        : null;
    const opponentCount = opponentRecord
        ? opponentRecord.wins + opponentRecord.draws + opponentRecord.losses
        : 0;

    const enrich = (base) => {
        const invite = getMatchHeroDockInviteCopy(match, base.id, isFinished);
        return { ...base, cta: invite.cta, hint: invite.hint };
    };

    return {
        isFinished,
        catalog: {
            kampoppsummering: enrich({ id: 'kampoppsummering', label: 'Oppsummering', shortLabel: 'Oppsumm.', icon: 'fa-chart-pie' }),
            kamptropp: enrich({
                id: 'kamptropp',
                label: 'Tropp',
                shortLabel: 'Tropp',
                icon: 'fa-users',
                badge: squadCount > 0 ? String(squadCount) : ''
            }),
            oppstilling: enrich({ id: 'oppstilling', label: 'Oppstilling', shortLabel: 'Oppstilling', icon: 'fa-sitemap' }),
            kampplan: enrich({ id: 'kampplan', label: 'Kampplan', shortLabel: 'Kampplan', icon: 'fa-clipboard-list' }),
            spillerbors: enrich({ id: 'spillerbors', label: 'Spillerbørs', shortLabel: 'Børs', icon: 'fa-star' }),
            trenernotater: enrich({ id: 'trenernotater', label: 'Notater', shortLabel: 'Notater', icon: 'fa-note-sticky' }),
            bytter: enrich({ id: 'bytter', label: 'Banetid', shortLabel: 'Banetid', icon: 'fa-clock' }),
            motstanderinfo: enrich({
                id: 'motstanderinfo',
                label: 'Motstander',
                shortLabel: 'Motstander',
                icon: 'fa-shield-halved',
                badge: opponentCount > 0 ? String(opponentCount) : ''
            })
        }
    };
}

/** Clash-style: battle center, orbit icons on sides, Kamp CTA under. */
function getMatchHeroStageLayout(match) {
    const { isFinished, catalog } = getMatchHeroStageCatalog(match);
    const primaryId = getMatchDetailsDefaultOpenPanel(match) || (isFinished ? 'kampoppsummering' : 'kamptropp');
    let flankIds;
    if (isFinished) {
        flankIds = primaryId === 'kampoppsummering'
            ? ['kamptropp', 'spillerbors']
            : ['kamptropp', 'motstanderinfo'];
    } else {
        flankIds = primaryId === 'oppstilling'
            ? ['kamptropp', 'kampplan']
            : ['oppstilling', 'kampplan'];
    }
    flankIds = flankIds.filter((id) => id && id !== primaryId && catalog[id]);

    const used = new Set([primaryId, ...flankIds]);
    const railOrder = isFinished
        ? ['oppstilling', 'kampplan', 'trenernotater', 'bytter', 'motstanderinfo', 'spillerbors', 'kampoppsummering']
        : ['spillerbors', 'trenernotater', 'bytter', 'motstanderinfo', 'kampplan', 'oppstilling', 'kamptropp'];
    const railItems = railOrder
        .filter((id) => catalog[id] && !used.has(id))
        .map((id) => catalog[id]);
    const splitAt = Math.ceil(railItems.length / 2);

    return {
        primary: catalog[primaryId],
        leftFlank: catalog[flankIds[0]] || null,
        rightFlank: catalog[flankIds[1]] || null,
        leftRail: railItems.slice(0, splitAt),
        rightRail: railItems.slice(splitAt)
    };
}

function buildMatchDetailHeroRailHtml(match, items, side = 'left') {
    if (!match || !items?.length) {
        return `<aside class="match-detail-hero-rail is-${side}" aria-hidden="true"></aside>`;
    }
    return `
        <aside class="match-detail-hero-rail is-${side}" aria-label="${side === 'left' ? 'Kampmeny venstre' : 'Kampmeny høyre'}">
            ${items.map((item) => buildMatchDetailHeroNavButtonHtml(match, item, 'orbit')).join('')}
        </aside>
    `;
}

function buildMatchDetailHeroDockHtml(match) {
    if (!match) return '';
    const layout = getMatchHeroStageLayout(match);
    return `
        <nav class="match-detail-hero-nav is-clash-dock relative z-10" aria-label="Kampseksjoner">
            <div class="match-detail-hero-dock-tray">
                <div class="match-detail-hero-dock-main">
                    ${layout.leftFlank ? buildMatchDetailHeroNavButtonHtml(match, layout.leftFlank, 'well') : '<span class="match-detail-hero-dock-spacer" aria-hidden="true"></span>'}
                    ${buildMatchDetailHeroNavButtonHtml(match, layout.primary, 'primary')}
                    ${layout.rightFlank ? buildMatchDetailHeroNavButtonHtml(match, layout.rightFlank, 'well') : '<span class="match-detail-hero-dock-spacer" aria-hidden="true"></span>'}
                </div>
            </div>
        </nav>
    `;
}

function buildMatchDetailHeroNavHtml(match) {
    /* Kept for callers; kampdetaljer uses stage + dock assembly in buildMatchDetailCardHtml. */
    return buildMatchDetailHeroDockHtml(match);
}

function buildMatchDetailCardHtml(match, options = {}) {
    const {
        extraClass = '',
        clickable = false,
        backOnClick = false,
        showWatermark = false,
        showAttendance = false,
        showHeroNav = false,
        battleHero,
        hideEdit = false,
        bottomContentHtml = ''
    } = options;
    const useBattleHero = battleHero ?? showHeroNav;
    const data = getMatchCardPresentation(match);
    const sides = getMatchCardSides(match);
    const cardClasses = [
        'match-detail-card',
        extraClass,
        useBattleHero ? 'is-battle-hero' : '',
        data.resultTone,
        (clickable || backOnClick) ? 'dashboard-click-card' : ''
    ].filter(Boolean).join(' ');
    const watermarkHtml = showWatermark
        ? `<div class="dashboard-next-match-watermark"><i class="fa-solid fa-shield-halved"></i></div>`
        : '';
    const matchAlerts = typeof window.buildMatchAlertData === 'function' ? window.buildMatchAlertData(match) : [];
    const alertChipHtml = matchAlerts.length > 0
        ? `
            <button type="button"
                    data-match-action="alert"
                    data-match-id="${escapeMatchHtml(match.id)}"
                    class="bsk-btn bsk-btn-chip bsk-btn-danger dashboard-alert-chip"
                    title="Vis merknader for denne kampen"
                    aria-label="Vis merknader for denne kampen">
                <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                <span>Merknader</span>
            </button>
        `
        : '';
    const footerAttendanceHtml = showAttendance && data.attendanceLabel
        ? `<div class="match-detail-footer-item">
                <i class="fa-solid fa-user-check"></i>
                <span>${escapeMatchHtml(data.attendanceLabel)}</span>
           </div>`
        : '';
    const clickAttrs = clickable
        ? `data-match-action="open-details" data-match-id="${escapeMatchHtml(match.id)}" role="button" tabindex="0"`
        : backOnClick
            ? 'data-match-action="go-back" role="button" tabindex="0" title="Tilbake" aria-label="Tilbake til forrige side"'
            : '';
    const mainHtml = useBattleHero
        ? `
            <div class="match-detail-battle relative z-10">
                <div class="match-detail-main match-detail-battle-arena">
                    ${renderMatchTeamHtml(sides.left)}
                    ${buildMatchDetailBattleCenterHtml(match, data)}
                    ${renderMatchTeamHtml(sides.right)}
                </div>
                ${buildMatchDetailBattleInfoHtml(match, data)}
            </div>
        `
        : `
            <div class="match-detail-main relative z-10">
                ${renderMatchTeamHtml(sides.left)}
                <div class="match-detail-center">
                    <span class="match-detail-time">${escapeMatchHtml(data.centerValue)}</span>
                    <span class="match-detail-sub">${escapeMatchHtml(data.centerLabel)}</span>
                </div>
                ${renderMatchTeamHtml(sides.right)}
            </div>
        `;
    const footerHtml = useBattleHero
        ? ''
        : `
            <div class="match-detail-footer relative z-10">
                <div class="match-detail-footer-item" title="${escapeMatchHtml(match.pitch || 'Ikke fastsatt')}">
                    <i class="fa-solid fa-location-dot"></i>
                    <span>${escapeMatchHtml(match.pitch || 'Ikke fastsatt')}</span>
                </div>
                ${footerAttendanceHtml}
                <div class="match-detail-footer-item">
                    <i class="fa-regular fa-clock"></i>
                    <span>${escapeMatchHtml(data.durationLabel)}</span>
                </div>
            </div>
        `;
    const editButtonHtml = hideEdit
        ? ''
        : `
                    <button
                        type="button"
                        data-match-action="edit"
                        data-match-id="${escapeMatchHtml(match.id)}"
                        class="${useBattleHero ? 'match-detail-edit-btn' : 'blknapp is-icon match-detail-edit-btn'}"
                        title="Endre kamp"
                        aria-label="Endre kamp"
                    >
                        <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                    </button>`;
    const cardTopHtml = `
            <div class="match-detail-card-top relative z-10">
                <div class="match-detail-meta">
                    <i class="fa-regular fa-calendar-days"></i>
                    <span>${escapeMatchHtml(data.dateLabel)}</span>
                    ${alertChipHtml}
                </div>
                <div class="match-detail-top-chips">
                    ${editButtonHtml}
                    <div class="${useBattleHero ? 'match-detail-chip match-detail-type-chip' : 'blknapp match-detail-chip'}" aria-label="${escapeMatchHtml(data.matchTypeLabel)}">
                        <i class="fa-solid fa-futbol" aria-hidden="true"></i>
                        <span>${escapeMatchHtml(data.matchTypeLabel)}</span>
                    </div>
                </div>
            </div>`;
    /* Kampdetaljer: battle card only (panels live below, same as desktop). */
    const heroCoreHtml = showHeroNav
        ? `
            <div class="match-detail-hero-frame">
                ${watermarkHtml}
                ${cardTopHtml}
                ${mainHtml}
                ${bottomContentHtml}
                ${footerHtml}
            </div>`
        : `
            ${watermarkHtml}
            ${cardTopHtml}
            ${mainHtml}
            ${bottomContentHtml}
            ${footerHtml}`;
    return `
        <article class="${cardClasses}" ${clickAttrs}>
            ${heroCoreHtml}
        </article>
    `;
}

window.buildMatchDetailCardHtml = buildMatchDetailCardHtml;
window.bindMatchListEvents = bindMatchListEvents;

const matchGamePlanTabs = [
    { id: 'offc', label: 'Offensiv corner', iconSrc: 'flag-ofc' },
    { id: 'defc', label: 'Defensiv corner', iconSrc: 'flag-dfc' },
    { id: 'roller', label: 'Roller', iconFa: 'fa-solid fa-user-tag' },
    { id: 'bench', label: 'Bytter', iconFa: 'fa-solid fa-right-left' },
    { id: 'kampplan', label: 'Notater', iconFa: 'fa-solid fa-clipboard-list' }
];

function buildMatchGamePlanTabIconHtml(tab, match = null) {
    const iconHtml = tab.iconSrc
        ? `<img class="match-game-plan-tab-icon" src="assets/img/${escapeMatchHtml(tab.iconSrc)}.svg?v=oc-dc-od-1" alt="" aria-hidden="true">`
        : (tab.iconFa
            ? `<i class="${escapeMatchHtml(tab.iconFa)} match-game-plan-tab-fa" aria-hidden="true"></i>`
            : escapeMatchHtml(tab.label));
    const badgeHtml = match ? buildMatchGamePlanTabBadgeHtml(match, tab) : '';
    return `${iconHtml}${badgeHtml}`;
}

const matchGamePlanStarterPositions = {
    GK: { top: '94%', left: '50%' },
    VMS: { top: '95%', left: '34%' },
    HMS: { top: '95%', left: '66%' },
    VB: { top: '85%', left: '16%' },
    HB: { top: '85%', left: '84%' },
    DM: { top: '80%', left: '63%' },
    OM: { top: '80%', left: '37%' },
    PM: { top: '55%', left: '60%' },
    VK: { top: '50%', left: '5%' },
    HK: { top: '50%', left: '95%' },
    SP: { top: '50%', left: '40%' }
};

const matchGamePlanStarterPositionIds = Object.keys(matchGamePlanStarterPositions);

const matchGamePlanFormations = {
    '4-2-4': {
        label: '4-2-4',
        positions: {
            GK: { top: '95%', left: '50%', label: 'Keeper' },
            VB: { top: '71%', left: '17%', label: 'Venstre bekk' },
            VMS: { top: '71%', left: '39%', label: 'Venstre stopper' },
            HMS: { top: '71%', left: '61%', label: 'Høyre stopper' },
            HB: { top: '71%', left: '83%', label: 'Høyre bekk' },
            DM: { top: '50%', left: '61%', label: 'Def midtbane' },
            PM: { top: '29%', left: '61%', label: 'Playmaker' },
            VK: { top: '29%', left: '17%', label: 'Venstre kant' },
            OM: { top: '50%', left: '39%', label: 'Off midtbane' },
            SP: { top: '29%', left: '39%', label: 'Spiss' },
            HK: { top: '29%', left: '83%', label: 'Høyre kant' }
        }
    },
    '4-3-3': {
        label: '4-3-3',
        positions: {
            GK: { top: '95%', left: '50%', label: 'Keeper' },
            VB: { top: '71%', left: '17%', label: 'Venstre bekk' },
            VMS: { top: '71%', left: '39%', label: 'Venstre stopper' },
            HMS: { top: '71%', left: '61%', label: 'Høyre stopper' },
            HB: { top: '71%', left: '83%', label: 'Høyre bekk' },
            DM: { top: '50%', left: '50%', label: 'Def midtbane' },
            OM: { top: '50%', left: '28%', label: 'Off midtbane' },
            PM: { top: '50%', left: '72%', label: 'Playmaker' },
            VK: { top: '29%', left: '28%', label: 'Venstre kant' },
            SP: { top: '29%', left: '50%', label: 'Spiss' },
            HK: { top: '29%', left: '72%', label: 'Høyre kant' }
        }
    },
    '4-2-3-1': {
        label: '4-2-3-1',
        positions: {
            GK: { top: '95%', left: '50%', label: 'Keeper' },
            VB: { top: '71%', left: '17%', label: 'Venstre bekk' },
            VMS: { top: '71%', left: '39%', label: 'Venstre stopper' },
            HMS: { top: '71%', left: '61%', label: 'Høyre stopper' },
            HB: { top: '71%', left: '83%', label: 'Høyre bekk' },
            DM: { top: '50%', left: '61%', label: 'Def midtbane' },
            PM: { top: '29%', left: '50%', label: 'Playmaker' },
            VK: { top: '29%', left: '28%', label: 'Venstre kant' },
            OM: { top: '50%', left: '39%', label: 'Off midtbane' },
            HK: { top: '29%', left: '72%', label: 'Høyre kant' },
            SP: { top: '8%', left: '50%', label: 'Spiss' }
        }
    },
    '4-5-1': {
        label: '4-5-1',
        positions: {
            GK: { top: '95%', left: '50%', label: 'Keeper' },
            VB: { top: '71%', left: '17%', label: 'Venstre bekk' },
            VMS: { top: '71%', left: '39%', label: 'Venstre stopper' },
            HMS: { top: '71%', left: '61%', label: 'Høyre stopper' },
            HB: { top: '71%', left: '83%', label: 'Høyre bekk' },
            VK: { top: '50%', left: '10%', label: 'Venstre kant' },
            DM: { top: '50%', left: '50%', label: 'Def midtbane' },
            OM: { top: '50%', left: '28%', label: 'Off midtbane' },
            PM: { top: '50%', left: '72%', label: 'Playmaker' },
            HK: { top: '50%', left: '90%', label: 'Høyre kant' },
            SP: { top: '29%', left: '50%', label: 'Spiss' }
        }
    },
    '3-4-1-2': {
        label: '3-4-1-2',
        positions: {
            GK: { top: '95%', left: '50%', label: 'Keeper' },
            VMS: { top: '71%', left: '26%', label: 'Venstre stopper' },
            MS: { top: '71%', left: '50%', label: 'Midtstopper' },
            HMS: { top: '71%', left: '74%', label: 'Høyre stopper' },
            VK: { top: '38%', left: '12%', label: 'Venstre kant' },
            OM: { top: '50%', left: '36%', label: 'Off midtbane' },
            DM: { top: '50%', left: '64%', label: 'Def midtbane' },
            HK: { top: '38%', left: '88%', label: 'Høyre kant' },
            PM: { top: '29%', left: '50%', label: 'Playmaker' },
            SP: { top: '10%', left: '36%', label: 'Spiss' },
            SP2: { top: '10%', left: '64%', label: 'Spiss' }
        }
    }
};

const matchGamePlanLineupOverlayOptions = [
    { id: 'bidrag', label: 'Bidrag', icon: 'fa-chart-line' },
    { id: 'startBenk', label: 'Start/benk', text: 'S/B' },
    { id: 'form', label: 'Form', icon: 'fa-heart-pulse' }
];

const matchGamePlanSamspillZoneOptions = [
    { id: 'av', label: 'Av' },
    { id: 'alle', label: 'Alle' },
    { id: 'forsvar', label: 'Forsvar' },
    { id: 'midtbane', label: 'Midtbane' },
    { id: 'angrep', label: 'Angrep' },
    { id: 'venstre', label: 'Venstre' },
    { id: 'sentral', label: 'Sentral' },
    { id: 'hoyre', label: 'Høyre' }
];

// OffC/DefC on attacking half-pitch (0% = goal line, 100% = halfway).
// 5 m / 16 m enlarged for mobile so three filled photos fit across the 5 m.
const matchGamePlanOffCPositions = {
    1: { top: '6%', left: '95%', tone: 'neutral' },
    // 2–4 sit just above the 5 m line, with a little air between
    2: { top: '13%', left: '59%', tone: 'green' },
    3: { top: '13%', left: '48%', tone: 'green' },
    4: { top: '13%', left: '37%', tone: 'green' },
    5: { top: '6%', left: '69%', tone: 'green' },
    6: { top: '44%', left: '72%', tone: 'yellow' },
    7: { top: '27%', left: '50%', tone: 'yellow' },
    8: { top: '44%', left: '28%', tone: 'yellow' },
    9: { top: '76%', left: '50%', tone: 'pink' },
    10: { top: '92%', left: '50%', tone: 'pink' }
};

const matchGamePlanDefCPositions = {
    1: { top: 'calc(10% - 2px)', left: '61%', tone: 'red' },
    2: { top: 'calc(10% - 2px)', left: '50%', tone: 'red' },
    3: { top: 'calc(10% - 2px)', left: '39%', tone: 'red' },
    // Slightly higher so print name chips sit closer under 1–3 / the 5 m line
    4: { top: 'calc(15% + 2px)', left: '61%', tone: 'red' },
    5: { top: 'calc(15% + 2px)', left: '50%', tone: 'red' },
    6: { top: 'calc(15% + 2px)', left: '39%', tone: 'red' },
    7: { top: 'calc(34% + 10px)', left: '50%', tone: 'yellow' },
    8: { top: 'calc(46% + 20px)', left: '24%', tone: 'yellow' },
    9: { top: 'calc(64% + 60px)', left: '18%', tone: 'green' },
    10: { top: 'calc(64% + 60px)', left: '82%', tone: 'green' }
};

window.getMatchGamePlanSetPiecePositions = function(planId) {
    return planId === 'defc' ? matchGamePlanDefCPositions : matchGamePlanOffCPositions;
};

window.buildMatchGamePlanSetPiecePreviewHtml = function(planId, highlightSlot) {
    const isDefC = planId === 'defc';
    const positions = isDefC ? matchGamePlanDefCPositions : matchGamePlanOffCPositions;
    const planLabel = isDefC ? 'DefC' : 'OffC';
    const highlight = String(highlightSlot || '');
    const nodesHtml = Object.entries(positions).map(([value, coords]) => {
        const isHighlight = String(value) === highlight;
        const stateClass = isHighlight ? ' is-highlight' : ' is-dimmed';
        return `
            <span
                class="match-game-plan-diagram-node is-${escapeMatchHtml(coords.tone || 'neutral')}${stateClass}"
                style="top: ${coords.top}; left: ${coords.left};"
                aria-label="${escapeMatchHtml(planLabel)} ${escapeMatchHtml(value)}"
            >${escapeMatchHtml(value)}</span>
        `;
    }).join('');
    const ballHtml = isDefC
        ? buildMatchGamePlanBallMarkerHtml({ top: '3%', left: '95%' }, 'DefC')
        : '';
    return buildMatchGamePlanPitchHtml({
        ariaLabel: `${planLabel} bane`,
        extraClass: 'live-setpiece-preview-pitch match-game-plan-setpiece-pitch',
        childrenHtml: nodesHtml + ballHtml
    });
};

const matchGamePlanRoleSlots = ['K', 'K2', 'Cv', 'Ch', 'F', 'F2', 'S', 'S2'];
const matchGamePlanBenchMinutes = ['10', '20', '30', '45', '50', '55', '60', '65', '70', '75', '80', '85'];

const matchGamePlanRoleLabels = {
    K: 'Kaptein',
    K2: 'Visekaptein',
    Cv: 'Corner v.',
    Ch: 'Corner h.',
    F: 'Frispark',
    F2: 'Frispark 2',
    S: 'Straffe',
    S2: 'Straffe 2'
};

const matchGamePlanAssignmentKeys = {
    offc: 'offcAssignments',
    defc: 'defcAssignments',
    roller: 'rolePlanAssignments'
};

const matchGamePlanPositionRequirements = {
    GK: ['Keeper'],
    VMS: ['Venstre stopper', 'Høyre stopper'],
    HMS: ['Høyre stopper', 'Venstre stopper'],
    MS: ['Venstre stopper', 'Høyre stopper'],
    VB: ['Venstre bekk'],
    HB: ['Høyre bekk'],
    DM: ['Defensiv midtbane'],
    OM: ['Offensiv midtbane'],
    PM: ['Playmaker'],
    VK: ['Venstre kant'],
    HK: ['Høyre kant'],
    SP: ['Spiss'],
    SP2: ['Spiss']
};

const matchGamePlanRelatedPositions = {
    VK: ['Venstre bekk', 'Høyre kant', 'Spiss'],
    HK: ['Høyre bekk', 'Venstre kant', 'Spiss'],
    SP: ['Venstre kant', 'Høyre kant'],
    SP2: ['Venstre kant', 'Høyre kant'],
    OM: ['Defensiv midtbane', 'Playmaker'],
    DM: ['Offensiv midtbane', 'Playmaker'],
    PM: ['Offensiv midtbane', 'Defensiv midtbane'],
    VB: ['Høyre bekk', 'Venstre stopper', 'Høyre stopper'],
    HB: ['Venstre bekk', 'Venstre stopper', 'Høyre stopper'],
    VMS: ['Venstre bekk', 'Høyre bekk'],
    HMS: ['Venstre bekk', 'Høyre bekk'],
    MS: ['Venstre bekk', 'Høyre bekk']
};

const matchGamePlanAttackSlotIds = ['VK', 'HK', 'SP', 'SP2']; // SP = SV in 3-4-1-2, SP2 = SH
const matchGamePlanMidfieldSlotIds = ['OM', 'DM', 'PM'];
const matchGamePlanDefenceSlotIds = ['VB', 'VMS', 'MS', 'HMS', 'HB']; // VMS = VS, HMS = HS. Not GK.

const matchGamePlanPositionLabels = {
    GK: 'Keeper',
    VMS: 'Venstre stopper',
    HMS: 'Høyre stopper',
    MS: 'Midtstopper',
    VB: 'Venstre bekk',
    HB: 'Høyre bekk',
    DM: 'Def midtbane',
    OM: 'Off midtbane',
    PM: 'Playmaker',
    VK: 'Venstre kant',
    HK: 'Høyre kant',
    SP: 'Spiss',
    SP2: 'Spiss'
};

const matchGamePlanPositionSortOrder = [
    'GK',
    'VMS',
    'MS',
    'HMS',
    'VB',
    'HB',
    'DM',
    'OM',
    'VK',
    'HK',
    'PM',
    'SP',
    'SP2'
];

function getMatchGamePlanPositionSortIndex(posId) {
    const index = matchGamePlanPositionSortOrder.indexOf(posId);
    return index === -1 ? 999 : index;
}

function compareMatchGamePlanPositions(posA, posB) {
    return getMatchGamePlanPositionSortIndex(posA) - getMatchGamePlanPositionSortIndex(posB)
        || String(posA).localeCompare(String(posB));
}

function getMatchGamePlanPlayerShortName(player) {
    return String(player?.navn || '').trim() || 'Spiller';
}

function getMatchGamePlanPlayerLastName(player) {
    const parts = String(player?.navn || '').trim().split(/\s+/).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : 'Spiller';
}

function getMatchGamePlanPlayerPhotoUrl(player) {
    return typeof window.getPlayerProfilePhotoUrl === 'function'
        ? window.getPlayerProfilePhotoUrl(player)
        : (player?.photoUrl || player?.bildeUrl || player?.avatarUrl || player?.imageUrl || player?.photo || '');
}

function getMatchGamePlanPlayerInitials(player) {
    return String(player?.navn || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part[0])
        .join('')
        .toUpperCase() || 'S';
}

function buildMatchStatsPlayerAvatarHtml(playerObj) {
    const photoUrl = getMatchGamePlanPlayerPhotoUrl(playerObj);
    const lastName = getMatchGamePlanPlayerLastName(playerObj);

    return `
        <div class="match-stats-player-card" aria-hidden="true">
            <span class="match-stats-player-card-visual">
                <span class="match-stats-player-card-photo-area">
                    <span class="match-stats-player-card-photo${photoUrl ? ' is-photo' : ''}">
                        ${photoUrl
                            ? `<img src="${escapeMatchHtml(photoUrl)}" alt="" loading="lazy" decoding="async">`
                            : '<i class="fa-solid fa-user" aria-hidden="true"></i>'}
                    </span>
                </span>
                <strong>${escapeMatchHtml(lastName)}</strong>
            </span>
        </div>
    `;
}

function buildMatchGamePlanHeadingAvatarHtml(player, posId) {
    const photoUrl = getMatchGamePlanPlayerPhotoUrl(player);
    const fallbackText = player ? getMatchGamePlanPlayerInitials(player) : posId;

    return `
        <span class="match-game-plan-heading-avatar" data-player-id="${escapeMatchHtml(player?.id || '')}">
            ${photoUrl
                ? `<img src="${escapeMatchHtml(photoUrl)}" alt="" class="match-game-plan-heading-avatar-img" loading="lazy" decoding="async">`
                : `<span>${escapeMatchHtml(fallbackText)}</span>`}
        </span>
    `;
}

function buildMatchGamePlanPlayerOptionAvatarHtml(player) {
    const photoUrl = getMatchGamePlanPlayerPhotoUrl(player);
    const fallbackText = player ? getMatchGamePlanPlayerInitials(player) : '?';

    if (photoUrl) {
        return `<span class="match-game-plan-player-avatar is-photo"><img src="${escapeMatchHtml(photoUrl)}" alt="" loading="lazy" decoding="async"></span>`;
    }

    return `<span class="match-game-plan-player-avatar"><span>${escapeMatchHtml(fallbackText)}</span></span>`;
}

const MATCH_PLAYER_SELECT_SANDBOX_ID = '__sandbox__';
window.MATCH_PLAYER_SELECT_SANDBOX_ID = MATCH_PLAYER_SELECT_SANDBOX_ID;

function isMatchPlayerSelectSandbox(matchOrId) {
    const id = typeof matchOrId === 'string' ? matchOrId : matchOrId?.id;
    return id === MATCH_PLAYER_SELECT_SANDBOX_ID;
}

function getMatchPlayerSelectMatch(matchId) {
    if (matchId === MATCH_PLAYER_SELECT_SANDBOX_ID) {
        return {
            id: MATCH_PLAYER_SELECT_SANDBOX_ID,
            matchGroup: typeof window.getPrimaryTeamName === 'function'
                ? (window.getPrimaryTeamName() || '')
                : '',
            formation: '4-2-4'
        };
    }
    return (window.activeMatches || []).find(item => item.id === matchId) || null;
}

function getMatchPlayerSelectFormation(match) {
    if (isMatchPlayerSelectSandbox(match)) {
        if (typeof window.getTacticalSandboxFormation === 'function') {
            return window.getTacticalSandboxFormation();
        }
        return '4-2-4';
    }
    return getMatchGamePlanDraftFormation(match);
}

function getMatchPlayerSelectLineup(match) {
    if (isMatchPlayerSelectSandbox(match)) {
        return { ...(window.tacticalLineup || window.liveLineup || {}) };
    }
    return getMatchGamePlanDraftLineup(match);
}

function getMatchPlayerSelectPlayers(match) {
    if (isMatchPlayerSelectSandbox(match)) {
        return [...(window.activePlayers || [])]
            .filter(player => window.isPlayerInCurrentSquadPool(player))
            .sort((a, b) => String(a.navn || '').localeCompare(String(b.navn || ''), 'nb', { sensitivity: 'base' }));
    }
    return getMatchGamePlanSelectablePlayers(match);
}

function getMatchGamePlanDraftFormationPositions(match) {
    const formation = matchGamePlanFormations[getMatchPlayerSelectFormation(match)] || matchGamePlanFormations['4-2-4'];
    return formation.positions || {};
}

function findMatchGamePlanPlayerById(match, playerId) {
    if (!playerId) return null;
    const fromActive = (window.activePlayers || []).find(player => player.id === playerId);
    if (fromActive) return fromActive;
    return getMatchDetailAttendingPlayers(match).find(player => player.id === playerId) || null;
}

function showMatchGamePlanPlayerSelectModal(modal) {
    if (!modal) return;
    modal.classList.add('match-game-plan-select-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeMatchGamePlanPlayerSelectModal() {
    const modal = document.getElementById('tacticalPlayerModal');
    if (!modal) return;
    modal.classList.remove('match-game-plan-select-modal', 'is-player-insight');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    if (typeof window.clearMatchGamePlanSetPieceActiveSlot === 'function') {
        window.clearMatchGamePlanSetPieceActiveSlot(window.activeMatchGamePlanTab || '');
    }
}

function getMatchGamePlanFitTagMeta(score) {
    if (score === 0) return { label: 'Primær', tone: 'is-primary' };
    if (score === 1) return { label: 'Sekundær', tone: 'is-secondary' };
    return { label: 'Annen', tone: 'is-other' };
}

function buildMatchGamePlanFitTagHtml(score) {
    const tag = getMatchGamePlanFitTagMeta(score);
    return `<span class="match-game-plan-player-tag ${tag.tone}">${escapeMatchHtml(tag.label)}</span>`;
}

function buildMatchGamePlanBenchPlacementOptionsHtml(match, player) {
    const lineup = getMatchGamePlanDraftLineup(match);
    const positions = getMatchGamePlanDraftFormationPositions(match);

    return Object.entries(positions)
        .sort(([posA], [posB]) => compareMatchGamePlanPositions(posA, posB))
        .map(([posId]) => {
            const targetPlayer = lineup[posId];
            const score = getMatchGamePlanPositionScore(player, posId, match);
            const positionLabel = getMatchGamePlanPositionLabel(posId);
            const avatarHtml = targetPlayer
                ? buildMatchGamePlanPlayerOptionAvatarHtml(targetPlayer)
                : `<span class="match-game-plan-player-avatar"><span>${escapeMatchHtml(posId)}</span></span>`;
            const detail = targetPlayer
                ? `Erstatter ${getMatchGamePlanPlayerShortName(targetPlayer)}`
                : 'Ledig posisjon';

            return `
                <button
                    type="button"
                    class="match-game-plan-player-option"
                    onclick="window.chooseMatchGamePlanPlayer('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(posId)}', '${escapeMatchJsString(player.id)}')"
                >
                    <span class="match-game-plan-player-status-dot ${targetPlayer ? 'is-on-pitch' : 'is-off-pitch'}" title="${targetPlayer ? 'Opptatt' : 'Ledig'}"></span>
                    ${avatarHtml}
                    <span class="match-game-plan-player-copy">
                        <strong>${escapeMatchHtml(positionLabel)}</strong>
                        <span>${escapeMatchHtml(detail)}</span>
                    </span>
                    ${buildMatchGamePlanFitTagHtml(score)}
                </button>
            `;
        })
        .join('');
}

function renderMatchGamePlanStarterCardNode(match, posId) {
    const formation = matchGamePlanFormations[getMatchGamePlanDraftFormation(match)] || matchGamePlanFormations['4-2-4'];
    const coords = formation.positions[posId];
    if (!coords) return;

    document.querySelectorAll(`.match-detail-lineup-pitch-wrap [data-game-plan-node="${posId}"]`).forEach(existingNode => {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = buildMatchGamePlanStarterCardNodeHtml(match, posId, coords).trim();
        existingNode.replaceWith(wrapper.firstElementChild);
    });
}

function refreshMatchGamePlanLineupAfterChange(match, affectedPosIds = []) {
    const uniquePosIds = [...new Set(affectedPosIds.filter(Boolean))];
    uniquePosIds.forEach(posId => renderMatchGamePlanStarterCardNode(match, posId));
    renderMatchDetailSquadList(match);
    syncMatchGamePlanLineupOverlayUi(match);
    syncMatchGamePlanPitchXiTotals(match);
    // Keep an active line-suggest preview in sync after applies; clear only when caller did.
    syncMatchGamePlanPitchSamspillZoneTotals(match);
    requestAnimationFrame(() => {
        if (typeof window.drawMatchGamePlanChemistryLines === 'function') {
            window.drawMatchGamePlanChemistryLines(match);
        }
    });
}

const matchGamePlanFormationSlotAliases = {
    '3-4-1-2': { VB: 'VK', HB: 'HK' }
};

function remapMatchGamePlanSlotIdForFormation(posId, formationId) {
    const aliases = matchGamePlanFormationSlotAliases[formationId] || {};
    const id = String(posId || '').trim();
    return aliases[id] || id;
}

function remapMatchGamePlanLineupSlotsForFormation(lineup, formationId, options = {}) {
    const aliases = matchGamePlanFormationSlotAliases[formationId];
    if (!aliases || !lineup || typeof lineup !== 'object') return lineup || {};
    const overwrite = Boolean(options.overwrite);
    const next = { ...lineup };
    Object.entries(aliases).forEach(([fromId, toId]) => {
        if (!toId || fromId === toId) return;
        if (next[fromId] && (overwrite || !next[toId])) next[toId] = next[fromId];
        delete next[fromId];
    });
    return next;
}

function getMatchGamePlanLineup(match) {
    let resolvedLineup;
    if (match?.lineupRefs && typeof match.lineupRefs === 'object') {
        resolvedLineup = {};
        Object.entries(match.lineupRefs).forEach(([posId, ref]) => {
            resolvedLineup[posId] = ref && typeof window.findPlayerByRef === 'function'
                ? window.findPlayerByRef(ref)
                : null;
        });
    } else {
        resolvedLineup = match && typeof match.lineup === 'object' && match.lineup ? match.lineup : {};
    }

    return remapMatchGamePlanLineupSlotsForFormation(
        resolvedLineup,
        getMatchGamePlanFormation(match),
        { overwrite: true }
    );
}

function getMatchGamePlanLineupRefs(lineup) {
    return Object.fromEntries(
        Object.entries(lineup || {}).map(([posId, player]) => [
            posId,
            player ? (window.getPlayerStorageKey?.(player) || player.id || player.navn || '') : ''
        ])
    );
}

function cloneMatchGamePlanLineup(lineup) {
    return Object.fromEntries(
        Object.entries(lineup || {}).map(([posId, player]) => [posId, player ? { ...player } : null])
    );
}

function getMatchGamePlanDraft(match) {
    window.matchGamePlanDrafts = window.matchGamePlanDrafts || {};
    if (!match?.id) return {
        lineup: cloneMatchGamePlanLineup(getMatchGamePlanLineup(match)),
        formation: getMatchGamePlanFormation(match),
        touched: false
    };

    if (!window.matchGamePlanDrafts[match.id]) {
        window.matchGamePlanDrafts[match.id] = {
            lineup: cloneMatchGamePlanLineup(getMatchGamePlanLineup(match)),
            formation: getMatchGamePlanFormation(match),
            touched: false
        };
    }

    return window.matchGamePlanDrafts[match.id];
}

function markMatchGamePlanDraftTouched(match) {
    if (!match?.id) return;
    const draft = getMatchGamePlanDraft(match);
    draft.touched = true;
}

function pruneMatchGamePlanDraftLineupForFormation(draft, formationId) {
    const remapped = remapMatchGamePlanLineupSlotsForFormation(draft.lineup, formationId);
    const validPosIds = new Set(getMatchGamePlanFormationPositionIds(formationId));
    draft.lineup = Object.fromEntries(
        Object.entries(remapped || {}).filter(([posId]) => validPosIds.has(posId))
    );
}

function resetMatchGamePlanDraft(match) {
    if (!match?.id) return;
    window.matchGamePlanDrafts = window.matchGamePlanDrafts || {};
    window.matchGamePlanDrafts[match.id] = {
        lineup: cloneMatchGamePlanLineup(getMatchGamePlanLineup(match)),
        formation: getMatchGamePlanFormation(match),
        touched: false
    };
}
window.resetMatchGamePlanDraft = resetMatchGamePlanDraft;

function getMatchGamePlanFormationPositions(formationId) {
    const formation = matchGamePlanFormations[formationId];
    return formation && formation.positions ? formation.positions : {};
}

function getMatchGamePlanFormationPositionIds(formationId) {
    const positions = getMatchGamePlanFormationPositions(formationId);
    if (Object.keys(positions).length) return Object.keys(positions);
    return Object.keys((matchGamePlanFormations['4-2-4'] || {}).positions || {});
}

function getMatchGamePlanKnownPositionIds() {
    const ids = new Set(matchGamePlanStarterPositionIds);
    Object.keys(matchGamePlanFormations).forEach((formationId) => {
        getMatchGamePlanFormationPositionIds(formationId).forEach((posId) => ids.add(posId));
    });
    return [...ids].sort(compareMatchGamePlanPositions);
}

function getMatchGamePlanBenchPositionIds(match, selectedPosId) {
    const ids = new Set(getMatchGamePlanKnownPositionIds());
    const selected = String(selectedPosId || '').trim();
    if (selected) ids.add(selected);
    return [...ids].sort(compareMatchGamePlanPositions);
}

function buildMatchGamePlanBenchPositionOptionsHtml(match, selectedPosId) {
    const formationId = getMatchGamePlanDraftFormation(match);
    return getMatchGamePlanBenchPositionIds(match, selectedPosId).map((posId) => {
        const label = getMatchGamePlanPositionBadgeLabel(posId, formationId);
        return `<option value="${escapeMatchHtml(posId)}" ${selectedPosId === posId ? 'selected' : ''}>${escapeMatchHtml(label)}</option>`;
    }).join('');
}

function getMatchGamePlanDraftPositionIds(match) {
    return getMatchGamePlanFormationPositionIds(getMatchGamePlanDraftFormation(match));
}

function normalizeMatchGamePlanStatsPositionId(posId) {
    const id = String(posId || '').trim();
    if (id === 'SP2') return 'SP';
    return id;
}

function checkMatchGamePlanDraftDirty(match) {
    if (!match?.id || !window.matchGamePlanDrafts?.[match.id]) return false;

    const savedFormation = getMatchGamePlanFormation(match);
    const draftFormation = getMatchGamePlanDraftFormation(match);
    if (savedFormation !== draftFormation) return true;

    const positionIds = getMatchGamePlanFormationPositionIds(draftFormation);
    const savedRefs = getMatchGamePlanLineupRefs(getMatchGamePlanLineup(match));
    const draftRefs = getMatchGamePlanLineupRefs(getMatchGamePlanDraftLineup(match));

    return positionIds.some(posId => (savedRefs[posId] || '') !== (draftRefs[posId] || ''));
}

function syncMatchLineupPanelTeaser(match) {
    if (!match) return;
    const panel = document.querySelector('#kampdetaljer-info [data-match-panel="oppstilling"]');
    const teaser = panel?.querySelector('.match-game-card-teaser');
    if (teaser) {
        teaser.textContent = getMatchLineupPanelTeaserText(match);
    }
}

function syncMatchGamePlanLineupSaveState(match) {
    const builder = document.querySelector('.match-detail-lineup-builder');
    if (!builder || !match) return;

    const saveBtn = builder.querySelector('.match-game-plan-lineup-save-btn');
    const clearBtn = builder.querySelector('.match-game-plan-lineup-clear-btn');
    const playerCount = getMatchGamePlanDraftLineupPlayerCount(match);
    const isDirty = checkMatchGamePlanDraftDirty(match);

    if (saveBtn) {
        saveBtn.classList.toggle('is-dirty', isDirty);
        saveBtn.setAttribute('aria-label', isDirty ? 'Lagre lagoppstilling' : 'Lagoppstilling lagret');
        saveBtn.title = isDirty ? 'Ulagrede endringer — trykk for å lagre' : 'Ingen ulagrede endringer';

        const label = saveBtn.querySelector('.match-game-plan-lineup-save-label');
        if (label) {
            label.textContent = isDirty ? 'Lagre' : 'Lagret';
        }
    }

    if (clearBtn) {
        const isArmed = playerCount > 0 && window._lineupClearArmedMatchId === match.id;
        clearBtn.disabled = playerCount === 0;
        clearBtn.classList.toggle('is-armed', isArmed);
        clearBtn.setAttribute('aria-label', playerCount === 0
            ? 'Nullstill lagoppstilling (ingen spillere på banen)'
            : (isArmed ? 'Bekreft: tøm banen' : 'Nullstill lagoppstilling'));
        clearBtn.title = playerCount === 0
            ? 'Ingen spillere å fjerne'
            : (isArmed ? 'Trykk igjen for å bekrefte at banen tømmes' : 'Trykk to ganger for å tømme banen');
    }

    syncMatchLineupPanelTeaser(match);

    if (isDirty) {
        setMatchDetailFeedback('[data-lineup-save-state]', '', '');
    }
}

function getMatchGamePlanDraftLineupPlayerCount(match) {
    const lineup = getMatchGamePlanDraftLineup(match);
    return getMatchGamePlanDraftPositionIds(match).filter(posId => lineup[posId]).length;
}
window.getMatchGamePlanDraftLineupPlayerCount = getMatchGamePlanDraftLineupPlayerCount;

function setMatchDetailFeedback(selector, message, variant = '', autoClearMs = 0) {
    const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!el) return;

    if (el._feedbackTimer) {
        clearTimeout(el._feedbackTimer);
        el._feedbackTimer = null;
    }

    el.textContent = message || '';
    el.hidden = !message;
    el.classList.remove('is-success', 'is-error', 'is-pending');
    if (message && variant) el.classList.add(`is-${variant}`);

    if (message && autoClearMs > 0) {
        el._feedbackTimer = setTimeout(() => {
            el.textContent = '';
            el.hidden = true;
            el.classList.remove('is-success', 'is-error', 'is-pending');
            el._feedbackTimer = null;
        }, autoClearMs);
    }
}

window.setMatchDetailFeedback = setMatchDetailFeedback;

window.isMatchGamePlanDraftDirty = function(matchOrId) {
    const match = typeof matchOrId === 'string'
        ? (window.activeMatches || []).find(item => item.id === matchOrId)
        : matchOrId;
    // Sync guard: only block remote refresh when this device has local lineup edits.
    // Diff-vs-saved alone is a false positive after opening an empty draft before lineup syncs.
    return Boolean(match?.id && window.matchGamePlanDrafts?.[match.id]?.touched);
};

function getMatchGamePlanDraftLineup(match) {
    return getMatchGamePlanDraft(match).lineup || {};
}

function getMatchGamePlanFormation(match) {
    const formation = match?.formation || match?.lineupFormation || '4-2-4';
    if (formation === '4-4-2') return '4-2-4';
    return matchGamePlanFormations[formation] ? formation : '4-2-4';
}
window.getMatchGamePlanFormation = getMatchGamePlanFormation;

function getMatchGamePlanDraftFormation(match) {
    const formation = getMatchGamePlanDraft(match).formation || getMatchGamePlanFormation(match);
    if (formation === '4-4-2') return '4-2-4';
    return matchGamePlanFormations[formation] ? formation : '4-2-4';
}

function getMatchGamePlanOffCAssignments(match) {
    return match && typeof match.offcAssignments === 'object' && match.offcAssignments ? match.offcAssignments : {};
}

function getMatchGamePlanAssignmentStorageKey(planId) {
    return matchGamePlanAssignmentKeys[planId] || '';
}

function sanitizeMatchGamePlanSetPieceAssignments(raw, planId) {
    const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const allowed = new Set(getMatchGamePlanSetPieceSlotIds(planId).map(String));
    const cleaned = {};
    Object.entries(source).forEach(([slot, value]) => {
        const slotId = String(slot || '').trim();
        if (!slotId || !allowed.has(slotId)) return;
        const nextValue = value == null ? '' : String(value).trim();
        if (!nextValue) return;
        cleaned[slotId] = nextValue;
    });
    return cleaned;
}

function getMatchGamePlanSetPieceAssignments(match, planId) {
    const key = getMatchGamePlanAssignmentStorageKey(planId);
    if (!key || !match) return {};
    // Always return a sanitized clone so OffC/DefC/Roller never share maps or foreign slots.
    return sanitizeMatchGamePlanSetPieceAssignments(match[key], planId);
}

function getMatchGamePlanBenchAssignments(match) {
    return match && typeof match.benchSubstitutionPlan === 'object' && match.benchSubstitutionPlan
        ? match.benchSubstitutionPlan
        : {};
}

function getMatchGamePlanBenchAssignment(match, playerRef) {
    const assignment = getMatchGamePlanBenchAssignments(match)[playerRef];
    if (!assignment) return { minute: '', position: '' };
    if (typeof assignment === 'string') return { minute: assignment, position: '' };
    return {
        minute: assignment.minute || '',
        position: assignment.position || ''
    };
}

function getMatchSuggestionPositions(player, match) {
    if (match) {
        const view = getMatchSeasonPlayerView(player, match);
        return { pos1: view.pos1 || '', pos2: view.pos2 || '' };
    }
    return { pos1: player?.pos1 || '', pos2: player?.pos2 || '' };
}

function readSuggestionPositions(player, parts) {
    if (parts?.match) return getMatchSuggestionPositions(player, parts.match);
    return { pos1: player?.pos1 || '', pos2: player?.pos2 || '' };
}

function getMatchGamePlanPositionScore(player, posId, match) {
    const preferred = matchGamePlanPositionRequirements[posId] || [];
    const related = matchGamePlanRelatedPositions[posId] || [];
    const { pos1, pos2 } = getMatchSuggestionPositions(player, match);
    if (preferred.includes(pos1)) return 0;
    if (preferred.includes(pos2)) return 1;
    if (related.includes(pos1) || related.includes(pos2)) return 1;
    return 2;
}

function playerHasSamspillPreferredFit(player, posId, match) {
    const preferred = matchGamePlanPositionRequirements[posId] || [];
    const { pos1, pos2 } = getMatchSuggestionPositions(player, match);
    return preferred.includes(pos1) || preferred.includes(pos2);
}

function getMatchGamePlanLineSlotIds(match, slotIds, zoneId) {
    const pitchSlots = new Set(getMatchGamePlanDraftPositionIds(match));
    const lineSlots = getMatchGamePlanSamspillZonePositions(match)[zoneId] || [];
    return slotIds.filter((posId) => pitchSlots.has(posId) || lineSlots.includes(posId));
}

function getMatchGamePlanSamspillAttackSlots(match) {
    return getMatchGamePlanLineSlotIds(match, matchGamePlanAttackSlotIds, 'angrep');
}

function getMatchGamePlanSamspillMidfieldSlots(match) {
    return getMatchGamePlanLineSlotIds(match, matchGamePlanMidfieldSlotIds, 'midtbane');
}

function getMatchGamePlanSamspillDefenceSlots(match) {
    return getMatchGamePlanLineSlotIds(match, matchGamePlanDefenceSlotIds, 'forsvar');
}

function playerFitsSamspillLineSlots(player, posId, slots, roleSlotIds, match) {
    if (!slots.includes(posId)) return false;
    return (roleSlotIds || slots).some((slot) => playerHasSamspillPreferredFit(player, slot, match));
}

function playerFitsSamspillSlot(player, posId, match) {
    if (playerHasSamspillPreferredFit(player, posId, match)) return true;
    if (playerFitsSamspillLineSlots(player, posId, getMatchGamePlanSamspillAttackSlots(match), matchGamePlanAttackSlotIds, match)) return true;
    if (playerFitsSamspillLineSlots(player, posId, getMatchGamePlanSamspillMidfieldSlots(match), matchGamePlanMidfieldSlotIds, match)) return true;
    if (playerFitsSamspillLineSlots(player, posId, getMatchGamePlanSamspillDefenceSlots(match), matchGamePlanDefenceSlotIds, match)) return true;
    return false;
}

function isMatchGamePlanPlayerAvailableForSamspill(player, match) {
    if (!player) return false;
    const injuryInfo = getMatchGamePlanPlayerInjuryInfo(player, match);
    return !injuryInfo.isInjured;
}

function getMatchGamePlanSamspillBenchForPositions(match, positions) {
    const lineup = getMatchGamePlanDraftLineup(match);
    const onPitchKeys = new Set(
        Object.values(lineup || {})
            .filter(Boolean)
            .map((player) => player.id || player.navn)
            .filter(Boolean)
    );
    const slots = [...new Set((positions || []).filter(Boolean))];
    return getMatchDetailAttendingPlayers(match).filter((player) => {
        const key = player.id || player.navn;
        if (!key || onPitchKeys.has(key)) return false;
        if (!isMatchGamePlanPlayerAvailableForSamspill(player, match)) return false;
        return slots.some((posId) => playerFitsSamspillSlot(player, posId, match));
    });
}

function getMatchGamePlanSamspillBenchByLine(match) {
    const lineup = getMatchGamePlanDraftLineup(match);
    const zones = getMatchGamePlanSamspillZonePositions(match);
    return {
        lag: getMatchGamePlanSamspillBenchForPositions(match, Object.keys(lineup || {})),
        forsvar: getMatchGamePlanSamspillBenchForPositions(match, zones.forsvar),
        midtbane: getMatchGamePlanSamspillBenchForPositions(match, zones.midtbane),
        angrep: getMatchGamePlanSamspillBenchForPositions(match, zones.angrep)
    };
}

function matchGamePlanSamePlayer(left, right) {
    if (!left || !right) return false;
    return (left.id && right.id && left.id === right.id)
        || (left.navn && right.navn && left.navn === right.navn);
}

function getMatchGamePlanPositionLabel(posId) {
    return matchGamePlanPositionLabels[posId] || posId;
}

function getMatchGamePlanPositionBadgeLabel(posId, formationId) {
    if (posId === 'VMS') return 'VS';
    if (posId === 'HMS') return 'HS';
    if (posId === 'SP2') return 'SH';
    if (posId === 'SP' && formationId === '3-4-1-2') return 'SV';
    return posId;
}

function getMatchGamePlanPlayerPosAbbrev(player, match) {
    const preferred = String(getMatchSuggestionPositions(player, match).pos1 || '').trim();
    if (!preferred) return '';
    if (/^[A-Z0-9]{1,3}$/i.test(preferred)) {
        return getMatchGamePlanPositionBadgeLabel(
            preferred.toUpperCase(),
            match ? getMatchGamePlanDraftFormation(match) : ''
        );
    }

    let posId = Object.keys(matchGamePlanPositionRequirements).find(
        (id) => matchGamePlanPositionRequirements[id][0] === preferred
    );
    if (!posId) {
        posId = Object.keys(matchGamePlanPositionRequirements).find(
            (id) => matchGamePlanPositionRequirements[id].includes(preferred)
        );
    }
    if (!posId && preferred === 'Midtstopper') posId = 'MS';
    if (!posId) return preferred;

    return getMatchGamePlanPositionBadgeLabel(
        posId,
        match ? getMatchGamePlanDraftFormation(match) : ''
    );
}

function getMatchGamePlanPlayerInjuryInfo(player, match) {
    if (!player || typeof window.getPlayerInjuryInfo !== 'function') {
        return { isInjured: false, type: 'frisk', label: '', shortLabel: '' };
    }
    const livePlayer = (typeof window.findPlayerByRef === 'function'
        ? window.findPlayerByRef(player)
        : null) || player;
    return window.getPlayerInjuryInfo(livePlayer, match?.date);
}

function buildMatchGamePlanPosBadgeHtml(positionLabel, player, options = {}) {
    const injuryInfo = player
        ? getMatchGamePlanPlayerInjuryInfo(player, options.match)
        : { isInjured: false, type: 'frisk', label: '', shortLabel: '' };
    const isInjured = Boolean(injuryInfo.isInjured);
    const label = String(positionLabel || '').trim();
    const showPositionWhenInjured = Boolean(options.showPositionWhenInjured);
    const showInjuryPosition = isInjured && showPositionWhenInjured && label;
    const title = isInjured
        ? (injuryInfo.label || injuryInfo.shortLabel || 'Skadet')
        : '';
    const injuryIconHtml = isInjured && !showInjuryPosition
        ? `<span class="match-game-plan-lineup-pos-badge-injury" aria-hidden="true"><i class="fa-solid fa-user-injured"></i></span>`
        : '';
    const labelHtml = label
        ? `<span class="match-game-plan-lineup-pos-badge-label">${escapeMatchHtml(label)}</span>`
        : '';

    if (!label && !isInjured) return '';

    return `
        <span
            class="match-game-plan-lineup-pos-badge${isInjured ? ' is-injured' : ''}${showInjuryPosition ? ' is-injured-position' : ''}${!label && isInjured ? ' is-injury-only' : ''}"
            aria-hidden="true"
            ${title ? `title="${escapeMatchHtml(title)}"` : ''}
        >
            ${injuryIconHtml}
            ${labelHtml}
        </span>
    `;
}

function getMatchDetailPositionCategory(pos1) {
    if (!pos1) return null;
    const normalized = String(pos1).trim();
    if (normalized === 'Keeper' || normalized.toLowerCase().includes('keeper')) return 'K';
    if (['Høyre bekk', 'Venstre bekk', 'Høyre stopper', 'Venstre stopper', 'Midtstopper'].includes(normalized)) return 'F';
    if (['Spiss', 'Høyre kant', 'Venstre kant'].includes(normalized)) return 'A';
    return 'M';
}

function getMatchDetailPitchPositionCategory(posId) {
    if (!posId) return null;
    if (posId === 'GK') return 'K';
    if (matchGamePlanDefenceSlotIds.includes(posId)) return 'F';
    if (matchGamePlanMidfieldSlotIds.includes(posId)) return 'M';
    if (matchGamePlanAttackSlotIds.includes(posId)) return 'A';
    return null;
}

function getMatchSeasonPlayerView(player, match) {
    const year = typeof window.getActivitySeasonYear === 'function'
        ? window.getActivitySeasonYear(match)
        : null;
    const season = year != null && typeof window.getPlayerSeasonData === 'function'
        ? window.getPlayerSeasonData(player, year)
        : null;
    if (season?.hasSeason) {
        return {
            pos1: season.pos1 || '',
            pos2: season.pos2 || '',
            draktnummer: season.draktnummer ?? '',
            spillerLag: season.spillerLag || '',
            status: season.status || '',
            hasSeason: true
        };
    }
    return {
        pos1: player?.pos1 || '',
        pos2: player?.pos2 || '',
        draktnummer: player?.draktnummer ?? player?.drakt ?? '',
        spillerLag: player?.spillerLag || '',
        status: player?.status || '',
        hasSeason: false
    };
}

window.getMatchSeasonPlayerView = getMatchSeasonPlayerView;
window.isPlayerInMatchSeasonSquad = isPlayerInMatchSeasonSquad;

function matchSeasonJerseySort(player, match) {
    const value = Number(getMatchSeasonPlayerView(player, match).draktnummer);
    return Number.isFinite(value) && value > 0 ? value : 999;
}

function isPlayerInMatchSeasonSquad(player, match) {
    if (!player) return false;
    if (player.isGuest || (typeof window.isGuestPlayerRef === 'function' && window.isGuestPlayerRef(player.id))) {
        return true;
    }
    const year = typeof window.getActivitySeasonYear === 'function'
        ? window.getActivitySeasonYear(match)
        : null;
    const view = getMatchSeasonPlayerView(player, match);
    const activityTeam = match?.matchGroup || match?.team || '';
    if (activityTeam && view.spillerLag && view.spillerLag !== activityTeam) return false;
    if (year != null && typeof window.isPlayerOnRosterForSeasonDate === 'function') {
        if (!window.isPlayerOnRosterForSeasonDate(player, match?.date, year)) return false;
    } else if (typeof window.isPlayerOnRosterForActivity === 'function' && !window.isPlayerOnRosterForActivity(player, match)) {
        return false;
    }
    if (view.hasSeason) return view.status !== 'Passiv';
    if (typeof window.isPlayerListedForActivity === 'function') return window.isPlayerListedForActivity(player, match);
    return typeof window.isPlayerInCurrentSquadPool === 'function'
        ? window.isPlayerInCurrentSquadPool(player)
        : true;
}

function getMatchDetailSquadPlayerCategory(match, player) {
    const pitchPosId = getMatchGamePlanPlayerPitchPosId(match, player);
    const pitchCategory = getMatchDetailPitchPositionCategory(pitchPosId);
    if (pitchCategory) return pitchCategory;
    return getMatchDetailPositionCategory(getMatchSeasonPlayerView(player, match).pos1) || 'M';
}

function getMatchDetailAttendingPlayers(match) {
    const teamPlayers = (window.activePlayers || [])
        .filter(p => isPlayerInMatchSeasonSquad(p, match))
        .sort((a, b) => matchSeasonJerseySort(a, match) - matchSeasonJerseySort(b, match) || a.navn.localeCompare(b.navn));
    const attendingRefs = typeof window.getMatchParticipantRefs === 'function'
        ? window.getMatchParticipantRefs(match)
        : window.getAttendingPlayerRefs(match.attendance);
    const benchPlayers = teamPlayers
        .filter(p => attendingRefs.some(ref => window.playerRefMatches(ref, p)))
        .sort((a, b) => matchSeasonJerseySort(a, match) - matchSeasonJerseySort(b, match) || a.navn.localeCompare(b.navn));
    const fallbackBenchPlayers = attendingRefs
        .filter(ref => !benchPlayers.some(p => window.playerRefMatches(ref, p)))
        .sort((a, b) => window.getPlayerNameFromRef(a).localeCompare(window.getPlayerNameFromRef(b)))
        .map(ref => {
            // Keep Passiv / other filtered-out players as full records when possible,
            // so kamptropp clicks still have a stable player id for innsikt.
            const known = typeof window.findPlayerByRef === 'function'
                ? window.findPlayerByRef(ref)
                : null;
            if (known) return known;
            const id = typeof window.isValidPlayerRefKey === 'function' && window.isValidPlayerRefKey(ref)
                ? ref
                : (ref || undefined);
            return {
                id,
                navn: window.getPlayerNameFromRef(ref),
                drakt: ''
            };
        });

    return [...benchPlayers, ...fallbackBenchPlayers];
}

function getMatchGamePlanPlayerPitchPosId(match, player) {
    const lineup = getMatchPlayerSelectLineup(match);
    const entry = Object.entries(lineup).find(([, lineupPlayer]) => matchGamePlanSamePlayer(lineupPlayer, player));
    return entry ? entry[0] : '';
}

function assignMatchGamePlanDraftLineupPlayer(lineup, posId, player) {
    const nextLineup = { ...lineup };

    if (player) {
        Object.keys(nextLineup).forEach(otherPosId => {
            if (otherPosId !== posId && matchGamePlanSamePlayer(nextLineup[otherPosId], player)) {
                nextLineup[otherPosId] = null;
            }
        });
        nextLineup[posId] = { ...player };
        return nextLineup;
    }

    nextLineup[posId] = null;
    return nextLineup;
}

function getMatchGamePlanDraftLineupPosIdsForPlayer(lineup, player) {
    if (!player) return [];
    return Object.entries(lineup || {})
        .filter(([, lineupPlayer]) => matchGamePlanSamePlayer(lineupPlayer, player))
        .map(([pitchPosId]) => pitchPosId);
}

function getMatchGamePlanPlayerKampbidrag(player, match) {
    const view = getMatchSeasonPlayerView(player, match);
    const teamName = match?.matchGroup || view.spillerLag || '';
    const year = typeof window.getActivitySeasonYear === 'function'
        ? window.getActivitySeasonYear(match)
        : null;
    return typeof window.getPlayerKampbidragSnitt === 'function'
        ? window.getPlayerKampbidragSnitt(player, teamName, year)
        : 0;
}

function buildMatchGamePlanBidragValueHtml(player, match) {
    const kampbidrag = getMatchGamePlanPlayerKampbidrag(player, match);
    const bidragText = kampbidrag > 0 ? String(kampbidrag) : '-';
    const bidragTone = getMatchGamePlanBidragToneClass(kampbidrag);
    const title = kampbidrag > 0 ? `Kampbidrag: ${kampbidrag}` : 'Kampbidrag: ingen data';

    return `<span class="match-game-plan-lineup-card-overlay match-game-plan-lineup-card-overlay-bidrag ${bidragTone}" title="${escapeMatchHtml(title)}">${escapeMatchHtml(bidragText)}</span>`;
}

function getMatchGamePlanPlayerForm(player, match) {
    if (!player?.navn || typeof window.calculatePlayerPerformanceChemistry !== 'function') return 0;
    const year = match && typeof window.getActivitySeasonYear === 'function'
        ? window.getActivitySeasonYear(match)
        : null;
    return window.calculatePlayerPerformanceChemistry(
        player.navn,
        year != null ? { yearFilter: year } : {}
    );
}

function getMatchGamePlanFormToneClass(score, teamName) {
    const tone = typeof window.getFormScoreTone === 'function'
        ? window.getFormScoreTone(score, teamName)
        : 'none';
    if (tone === 'green') return 'is-green';
    if (tone === 'amber') return 'is-amber';
    if (tone === 'red') return 'is-red';
    return 'is-muted';
}

function buildMatchGamePlanFormValueHtml(player, match) {
    const teamName = match?.matchGroup || player?.spillerLag || '';
    const formScore = getMatchGamePlanPlayerForm(player, match);
    const formText = formScore > 0 ? String(formScore) : '-';
    const formTone = getMatchGamePlanFormToneClass(formScore, teamName);
    const title = formScore > 0 ? `Form: ${formScore}/100` : 'Form: ingen data';

    return `<span class="match-game-plan-lineup-card-overlay match-game-plan-lineup-card-overlay-form ${formTone}" title="${escapeMatchHtml(title)}">${escapeMatchHtml(formText)}</span>`;
}

function getMatchGamePlanPitchXiPlayersFromLineup(lineup) {
    const seen = new Set();
    const players = [];
    Object.values(lineup || {}).forEach(player => {
        if (!player) return;
        const key = player.id || player.navn || '';
        if (!key || seen.has(key)) return;
        seen.add(key);
        players.push(player);
    });
    return players;
}

function getMatchGamePlanPitchXiPlayers(match) {
    return getMatchGamePlanPitchXiPlayersFromLineup(getMatchGamePlanDraftLineup(match));
}

function matchHasSavedGamePlanLineup(match) {
    if (!match) return false;
    if (match.lineupRefs && typeof match.lineupRefs === 'object'
        && Object.values(match.lineupRefs).some(Boolean)) {
        return true;
    }
    if (match.lineup && typeof match.lineup === 'object'
        && Object.values(match.lineup).some(Boolean)) {
        return true;
    }
    return false;
}

function getMatchGamePlanPitchXiPreviousMatch(match) {
    if (!match) return null;
    const teamName = match.matchGroup || '';
    const matchTime = match.date ? new Date(match.date).getTime() : NaN;

    return (window.activeMatches || [])
        .filter(candidate => {
            if (!candidate || candidate.id === match.id) return false;
            if (teamName && candidate.matchGroup !== teamName) return false;
            if (!matchHasSavedGamePlanLineup(candidate)) return false;
            if (Number.isFinite(matchTime) && candidate.date) {
                const candidateTime = new Date(candidate.date).getTime();
                if (!Number.isFinite(candidateTime) || candidateTime >= matchTime) return false;
            } else if (typeof window.isHistoricalActivity === 'function'
                && !window.isHistoricalActivity(candidate)) {
                return false;
            }
            return true;
        })
        .sort((left, right) => String(right.date || '').localeCompare(String(left.date || '')))[0] || null;
}

function getMatchGamePlanPitchXiAveragesFromPlayers(players, match, statsByName) {
    const stats = statsByName || getMatchGamePlanPitchXiStatsByName(match);
    const count = (players || []).length;
    if (!count) {
        return { playerCount: 0, sesong: null, kampbidrag: null, form: null, snittBors: null };
    }

    let sesong = 0;
    let kampbidrag = 0;
    let form = 0;
    let snittBors = 0;
    players.forEach(player => {
        const row = stats.get(player.navn) || null;
        sesong += Number(row?.totalScore) || 0;
        kampbidrag += Number(getMatchGamePlanPlayerKampbidrag(player, match)) || 0;
        form += Number(getMatchGamePlanPlayerForm(player, match)) || 0;
        snittBors += Number(row?.snittBors) || 0;
    });

    return {
        playerCount: count,
        sesong: Math.round(sesong / count),
        kampbidrag: Math.round(kampbidrag / count),
        form: Math.round(form / count),
        snittBors: Math.round((snittBors / count) * 10) / 10
    };
}

function getMatchGamePlanPitchXiSamspillAverageForLineup(lineup, match, formationId) {
    const pairs = typeof window.collectSamspillLineupPairs === 'function'
        ? window.collectSamspillLineupPairs(lineup, {
            ...getMatchGamePlanSamspillFilter(match),
            formationId: formationId || getMatchGamePlanFormation(match)
        })
        : [];
    const scores = (pairs || [])
        .map(pair => Number(pair?.score))
        .filter(score => Number.isFinite(score) && score > 0);
    if (!scores.length) return null;
    return Math.round(scores.reduce((total, score) => total + score, 0) / scores.length);
}

function getMatchGamePlanPitchXiPreviousComparison(match, statsByName) {
    const previousMatch = getMatchGamePlanPitchXiPreviousMatch(match);
    if (!previousMatch) return null;

    const lineup = getMatchGamePlanLineup(previousMatch) || {};
    const players = getMatchGamePlanPitchXiPlayersFromLineup(lineup);
    if (!players.length) return null;

    const averages = getMatchGamePlanPitchXiAveragesFromPlayers(players, previousMatch, statsByName);
    const samspill = getMatchGamePlanPitchXiSamspillAverageForLineup(
        lineup,
        previousMatch,
        getMatchGamePlanFormation(previousMatch)
    );
    const opponent = previousMatch.opponent || 'forrige kamp';
    const dateLabel = previousMatch.date
        ? new Date(previousMatch.date).toLocaleDateString('no-NO', { day: '2-digit', month: '2-digit' })
        : '';

    return {
        opponent,
        dateLabel,
        sesong: averages.sesong,
        kampbidrag: averages.kampbidrag,
        form: averages.form,
        snittBors: averages.snittBors,
        samspill
    };
}

function formatMatchGamePlanPitchXiPreviousLabel(previous, key, { decimals = 0 } = {}) {
    if (!previous) return null;
    const raw = previous[key];
    const opponent = String(previous.opponent || 'motstander').trim();
    const dateLabel = String(previous.dateLabel || '').trim();
    const vsText = dateLabel ? `vs ${opponent} ${dateLabel}` : `vs ${opponent}`;
    if (raw == null || !Number.isFinite(Number(raw))) {
        return `– ${vsText}`;
    }
    const value = decimals > 0
        ? Number(raw).toFixed(decimals)
        : String(Math.round(Number(raw)));
    return `${value} ${vsText}`;
}

function getMatchGamePlanPitchXiStatsByName(match) {
    if (typeof window.buildPlayerStatsData !== 'function') return new Map();
    const year = typeof window.getActivitySeasonYear === 'function'
        ? window.getActivitySeasonYear(match)
        : null;
    const rows = window.buildPlayerStatsData({ applyYearFilter: true, yearFilter: year }) || [];
    const byName = new Map();
    rows.forEach(row => {
        if (row?.navn) byName.set(row.navn, row);
    });
    return byName;
}

function getMatchGamePlanPitchXiReferencePlayers(match) {
    const attending = typeof getMatchDetailAttendingPlayers === 'function'
        ? getMatchDetailAttendingPlayers(match).filter(player => player?.navn)
        : [];
    if (attending.length >= 8) return attending;

    const teamName = match?.matchGroup || '';
    return (window.activePlayers || []).filter(player => (
        player?.navn
        && isPlayerInMatchSeasonSquad(player, match)
        && (!teamName || getMatchSeasonPlayerView(player, match).spillerLag === teamName)
    ));
}

function getMatchGamePlanPitchXiMetricMedian(values) {
    if (typeof window.getMedianOfNumbers === 'function') {
        return window.getMedianOfNumbers(values);
    }
    const sorted = (values || [])
        .map(Number)
        .filter(value => Number.isFinite(value) && value > 0)
        .sort((a, b) => a - b);
    if (!sorted.length) return null;
    const middle = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 === 0
        ? (sorted[middle - 1] + sorted[middle]) / 2
        : sorted[middle];
    return Math.round(median * 10) / 10;
}

function getMatchGamePlanPitchXiMedians(match, statsByName) {
    const referencePlayers = getMatchGamePlanPitchXiReferencePlayers(match);
    const sesongValues = [];
    const kampbidragValues = [];
    const formValues = [];
    const snittBorsValues = [];

    referencePlayers.forEach(player => {
        const row = statsByName.get(player.navn) || null;
        const sesong = Number(row?.totalScore) || 0;
        const kampbidrag = Number(getMatchGamePlanPlayerKampbidrag(player, match)) || 0;
        const form = Number(getMatchGamePlanPlayerForm(player, match)) || 0;
        const snittBors = Number(row?.snittBors) || 0;
        if (sesong > 0) sesongValues.push(sesong);
        if (kampbidrag > 0) kampbidragValues.push(kampbidrag);
        if (form > 0) formValues.push(form);
        if (snittBors > 0) snittBorsValues.push(snittBors);
    });

    return {
        sesong: getMatchGamePlanPitchXiMetricMedian(sesongValues),
        kampbidrag: getMatchGamePlanPitchXiMetricMedian(kampbidragValues),
        form: getMatchGamePlanPitchXiMetricMedian(formValues),
        snittBors: getMatchGamePlanPitchXiMetricMedian(snittBorsValues),
        referenceCount: referencePlayers.length
    };
}

function getMatchGamePlanPitchXiTone(value, median, threshold) {
    if (!(Number(value) > 0) || median == null || !(Number(median) > 0)) return 'muted';
    const delta = Number(value) - Number(median);
    if (delta >= threshold) return 'green';
    if (delta <= -threshold) return 'red';
    return 'amber';
}

function formatMatchGamePlanPitchXiMedianLabel(median, { decimals = 0 } = {}) {
    if (median == null || !(Number(median) > 0)) return null;
    if (decimals > 0) return Number(median).toFixed(decimals);
    return String(Math.round(Number(median)));
}

function getMatchGamePlanPitchXiTotals(match) {
    const players = getMatchGamePlanPitchXiPlayers(match);
    const statsByName = getMatchGamePlanPitchXiStatsByName(match);
    const medians = getMatchGamePlanPitchXiMedians(match, statsByName);
    const averages = getMatchGamePlanPitchXiAveragesFromPlayers(players, match, statsByName);
    const previous = getMatchGamePlanPitchXiPreviousComparison(match, statsByName);

    if (!averages.playerCount) {
        return {
            playerCount: 0,
            sesong: 0,
            kampbidrag: 0,
            form: 0,
            snittBors: 0,
            medians,
            previous
        };
    }

    return {
        ...averages,
        medians,
        previous,
        tones: {
            sesong: getMatchGamePlanPitchXiTone(averages.sesong, medians.sesong, 5),
            kampbidrag: getMatchGamePlanPitchXiTone(averages.kampbidrag, medians.kampbidrag, 2),
            // Same rule as after-match chips: green above tropp, amber near/just below, red far below.
            form: getMatchSummaryVsSeasonTone(averages.form, medians.form, 8),
            snittBors: getMatchGamePlanPitchXiTone(averages.snittBors, medians.snittBors, 0.3)
        }
    };
}

function formatMatchGamePlanPitchXiTotal(value, { decimals = 0, hasPlayers = false } = {}) {
    if (!hasPlayers) return '-';
    const numeric = Number(value) || 0;
    if (decimals > 0) return numeric.toFixed(decimals);
    return String(Math.round(numeric));
}

function getMatchGamePlanPitchXiFormHint(match) {
    const lineup = getMatchGamePlanDraftLineup(match) || {};
    const formationId = getMatchGamePlanDraftFormation(match);
    const pitchEntries = Object.entries(lineup)
        .filter(([, player]) => player)
        .map(([posId, player]) => ({
            posId,
            posLabel: getMatchGamePlanPositionBadgeLabel(posId, formationId) || posId,
            player,
            value: Number(getMatchGamePlanPlayerForm(player, match)) || 0
        }))
        .filter(entry => entry.value > 0);

    if (!pitchEntries.length) return null;

    const worst = [...pitchEntries].sort((left, right) => (
        left.value - right.value
        || String(left.posLabel).localeCompare(String(right.posLabel), 'nb')
    ))[0];

    const onPitchIds = new Set(
        Object.values(lineup).filter(Boolean).map(player => player.id || player.navn).filter(Boolean)
    );
    const benchEntries = getMatchDetailAttendingPlayers(match)
        .filter(player => {
            const key = player.id || player.navn || '';
            if (!key || onPitchIds.has(key)) return false;
            // Only suggest players who can realistically cover the weak slot.
            return getMatchGamePlanPositionScore(player, worst.posId, match) <= 1;
        })
        .map(player => ({
            player,
            value: Number(getMatchGamePlanPlayerForm(player, match)) || 0,
            fit: getMatchGamePlanPositionScore(player, worst.posId, match)
        }))
        .filter(entry => entry.value > worst.value)
        .sort((left, right) => (
            left.fit - right.fit
            || right.value - left.value
            || String(left.player?.navn || '').localeCompare(String(right.player?.navn || ''), 'nb')
        ));

    if (benchEntries.length) {
        const bestBench = benchEntries[0];
        const currentSum = pitchEntries.reduce((total, entry) => total + entry.value, 0);
        const currentAverage = currentSum / pitchEntries.length;
        const improvedAverage = (currentSum - worst.value + bestBench.value) / pitchEntries.length;
        const delta = Math.round(improvedAverage - currentAverage);
        if (delta > 0) {
            const benchName = getMatchGamePlanPlayerLastName(bestBench.player)
                || getMatchGamePlanPlayerDisplayName(bestBench.player);
            return {
                type: 'upgrade',
                delta,
                posLabel: worst.posLabel,
                weakValue: worst.value,
                benchName,
                benchValue: bestBench.value,
                title: `${benchName} (${bestBench.value}) inn for ${worst.posLabel} (${worst.value}) hever Form-snittet med ca. +${delta}`
            };
        }
    }

    return {
        type: 'weak',
        posLabel: worst.posLabel,
        weakValue: worst.value,
        title: `Lavest Form på banen: ${worst.posLabel} (${worst.value})`
    };
}

function getMatchGamePlanPitchXiSamspillAverage(match) {
    return getMatchGamePlanPitchXiSamspillAverageForLineup(
        getMatchGamePlanDraftLineup(match),
        match,
        getMatchGamePlanDraftFormation(match)
    );
}

function getMatchGamePlanPitchXiSamspillTone(score) {
    if (score == null || !(Number(score) > 0)) return 'muted';
    // Same bands as samspill line totals: strong / ok / weak.
    if (score >= 62) return 'green';
    if (score >= 48) return 'amber';
    return 'red';
}

function buildMatchGamePlanPitchXiTotalsHtml(match) {
    const totals = getMatchGamePlanPitchXiTotals(match);
    const hasPlayers = totals.playerCount > 0;
    const tones = totals.tones || {};
    const previous = totals.previous || null;
    const formHint = hasPlayers ? getMatchGamePlanPitchXiFormHint(match) : null;
    const formUpgrade = formHint?.type === 'upgrade' ? formHint : null;
    const rows = [
        {
            key: 'sesong',
            label: 'Sesong',
            icon: 'fa-ranking-star',
            value: formatMatchGamePlanPitchXiTotal(totals.sesong, { hasPlayers }),
            previousLabel: formatMatchGamePlanPitchXiPreviousLabel(previous, 'sesong'),
            tone: tones.sesong || 'muted'
        },
        {
            key: 'kampbidrag',
            label: 'Kampbidrag',
            icon: 'fa-chart-line',
            value: formatMatchGamePlanPitchXiTotal(totals.kampbidrag, { hasPlayers }),
            previousLabel: formatMatchGamePlanPitchXiPreviousLabel(previous, 'kampbidrag'),
            tone: tones.kampbidrag || 'muted'
        },
        {
            key: 'form',
            label: 'Form',
            icon: 'fa-heart-pulse',
            value: formatMatchGamePlanPitchXiTotal(totals.form, { hasPlayers }),
            previousLabel: formatMatchGamePlanPitchXiPreviousLabel(previous, 'form'),
            tone: tones.form || 'muted',
            upgrade: formUpgrade
        },
        {
            key: 'snittbors',
            label: 'Snittbørs',
            icon: 'fa-star',
            value: formatMatchGamePlanPitchXiTotal(totals.snittBors, { decimals: 1, hasPlayers }),
            previousLabel: formatMatchGamePlanPitchXiPreviousLabel(previous, 'snittBors', { decimals: 1 }),
            tone: tones.snittBors || 'muted'
        }
    ];

    return `
        <div class="match-game-plan-pitch-xi-totals" data-pitch-xi-totals aria-label="Snitt for spillere på banen">
            ${rows.map(row => {
                const toneClass = row.tone && row.tone !== 'muted' ? ` is-${row.tone}` : '';
                const upgradeClass = row.upgrade ? ' has-upgrade' : '';
                const title = row.previousLabel || '';
                const upgradeHtml = row.upgrade
                    ? `<i class="fa-solid fa-arrow-up match-game-plan-pitch-xi-upgrade" aria-hidden="true"></i>`
                    : '';
                return `
                <span class="match-game-plan-pitch-xi-totals-row${toneClass}${upgradeClass}"${title ? ` title="${escapeMatchHtml(title)}"` : ''}>
                    <i class="fa-solid ${escapeMatchHtml(row.icon)}" aria-hidden="true"></i>
                    <span data-pitch-xi-total="${escapeMatchHtml(row.key)}">${escapeMatchHtml(row.value)}</span>
                    ${upgradeHtml}
                </span>
            `;
            }).join('')}
        </div>
    `;
}

function syncMatchGamePlanPitchXiTotals(match) {
    const host = document.querySelector('.match-detail-lineup-pitch-wrap [data-pitch-xi-totals]');
    if (!host || !match) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = buildMatchGamePlanPitchXiTotalsHtml(match).trim();
    const next = wrapper.firstElementChild;
    if (next) host.replaceWith(next);
}

function getMatchGamePlanPitchSamspillTroppPlayersForZone(match, zoneId) {
    const referencePlayers = getMatchGamePlanPitchXiReferencePlayers(match)
        .filter((player) => isMatchGamePlanPlayerAvailableForSamspill(player, match));
    if (!zoneId || zoneId === 'lag') return referencePlayers;

    const slots = getMatchGamePlanSamspillZonePositions(match)[zoneId] || [];
    if (!slots.length) return referencePlayers;
    return referencePlayers.filter((player) => (
        slots.some((posId) => playerFitsSamspillSlot(player, posId, match))
    ));
}

function getMatchGamePlanPitchSamspillTroppPairScores(match, zoneId) {
    const players = getMatchGamePlanPitchSamspillTroppPlayersForZone(match, zoneId);
    if (players.length < 2 || typeof window.getDuoSamspill !== 'function') return [];

    const chemOptions = getMatchGamePlanSamspillFilter(match);
    const scores = [];
    for (let i = 0; i < players.length; i += 1) {
        for (let j = i + 1; j < players.length; j += 1) {
            const samspill = window.getDuoSamspill(players[i], players[j], chemOptions);
            const score = Number(samspill?.score);
            if (Number.isFinite(score) && score > 0) scores.push(score);
        }
    }
    return scores;
}

function getMatchGamePlanPitchSamspillTroppMedianCacheKey(match) {
    const refs = getMatchGamePlanPitchXiReferencePlayers(match)
        .map((player) => player?.id || player?.navn || '')
        .filter(Boolean)
        .sort()
        .join(',');
    return `${match?.id || ''}|${refs}`;
}

function getMatchGamePlanPitchSamspillTroppMedians(match) {
    window._matchGamePlanSamspillTroppMedianCache = window._matchGamePlanSamspillTroppMedianCache || {};
    const cacheKey = getMatchGamePlanPitchSamspillTroppMedianCacheKey(match);
    if (window._matchGamePlanSamspillTroppMedianCache[cacheKey]) {
        return window._matchGamePlanSamspillTroppMedianCache[cacheKey];
    }

    // Lag all-pairs is enough as tropp baseline; per-line pools were O(n²) × 4 on every open.
    const lagMedian = getMatchGamePlanPitchXiMetricMedian(
        getMatchGamePlanPitchSamspillTroppPairScores(match, 'lag')
    );
    const medians = {
        lag: lagMedian,
        angrep: lagMedian,
        midtbane: lagMedian,
        forsvar: lagMedian
    };
    window._matchGamePlanSamspillTroppMedianCache[cacheKey] = medians;
    return medians;
}

function getMatchGamePlanPitchSamspillZoneTone(score, troppMedian) {
    if (score == null || !(Number(score) > 0)) return 'muted';
    // Same relative idea as left XI chips: current snitt vs tropp-median.
    if (troppMedian != null && Number(troppMedian) > 0) {
        return getMatchGamePlanPitchXiTone(score, troppMedian, 5);
    }
    return getMatchGamePlanPitchXiSamspillTone(score);
}

function getMatchGamePlanPitchSamspillZoneScoresForLineup(lineup, match, formationId, options = {}) {
    if (!lineup || typeof window.collectSamspillLineupPairs !== 'function') return {};
    const formation = formationId || getMatchGamePlanFormation(match);
    const filter = {
        ...getMatchGamePlanSamspillFilter(match),
        formationId: formation,
        ...options
    };
    if (Object.prototype.hasOwnProperty.call(options, 'excludeMatchId')) {
        filter.excludeMatchId = options.excludeMatchId;
    }
    const pairs = window.collectSamspillLineupPairs(lineup, filter);
    const lineZones = getMatchGamePlanSamspillZonePositions(match);
    if (typeof window.buildSamspillLineTotals !== 'function') {
        const lagPairs = pairs || [];
        const scores = lagPairs
            .map((pair) => Number(pair?.score))
            .filter((score) => Number.isFinite(score) && score > 0);
        if (!scores.length) return {};
        return {
            lag: Math.round(scores.reduce((total, score) => total + score, 0) / scores.length)
        };
    }
    const totals = window.buildSamspillLineTotals(
        pairs,
        {
            forsvar: lineZones.forsvar || [],
            midtbane: lineZones.midtbane || [],
            angrep: lineZones.angrep || []
        },
        {},
        { formationId: formation }
    );
    return Object.fromEntries(
        (totals?.lines || [])
            .filter((line) => line?.id)
            .map((line) => [line.id, line.score])
    );
}

function getMatchGamePlanPitchSamspillZonePreviousScores(match) {
    const previousMatch = getMatchGamePlanPitchXiPreviousMatch(match);
    if (!previousMatch) return null;
    const lineup = getMatchGamePlanLineup(previousMatch) || {};
    if (!Object.keys(lineup).length) return null;
    const scores = getMatchGamePlanPitchSamspillZoneScoresForLineup(
        lineup,
        previousMatch,
        getMatchGamePlanFormation(previousMatch)
    );
    if (!Object.keys(scores).length) return null;
    const opponent = previousMatch.opponent || 'forrige kamp';
    const dateLabel = previousMatch.date
        ? new Date(previousMatch.date).toLocaleDateString('no-NO', { day: '2-digit', month: '2-digit' })
        : '';
    return { opponent, dateLabel, scores };
}

function buildMatchGamePlanPitchSamspillZoneTotalsPlaceholderHtml() {
    return `
        <div
            class="match-game-plan-pitch-samspill-zones"
            data-pitch-samspill-zones
            data-pitch-samspill-zones-pending
            aria-label="Samspillsnitt per linje"
        ></div>
    `;
}

function buildMatchGamePlanPitchSamspillZoneTotalsHtml(match) {
    const briefing = typeof getMatchGamePlanSamspillBriefing === 'function'
        ? getMatchGamePlanSamspillBriefing(match, { skipBestSearch: true })
        : { totals: { lines: [] } };
    const lineById = Object.fromEntries(
        (briefing?.totals?.lines || []).map((line) => [line.id, line])
    );
    const troppMedians = getMatchGamePlanPitchSamspillTroppMedians(match);
    const previousZones = getMatchGamePlanPitchSamspillZonePreviousScores(match);
    const previousScores = previousZones?.scores || {};
    const rowOrder = [
        { id: 'lag', label: 'Lag', shortLabel: null, icon: 'fa-link' },
        { id: 'angrep', label: 'Angrep', shortLabel: 'A', icon: null },
        { id: 'midtbane', label: 'Midtbane', shortLabel: 'M', icon: null },
        { id: 'forsvar', label: 'Forsvar', shortLabel: 'F', icon: null }
    ];

    const activeSuggest = getMatchGamePlanLineSuggest(match);
    const rows = rowOrder.map(({ id, label, shortLabel, icon }) => {
        const line = lineById[id] || null;
        const score = line?.score;
        const bestScore = line?.bestScore;
        // Line chips use click-to-suggest instead of nå/best — old bestScore ignores empty slots / swaps.
        const usesSuggestButton = isMatchGamePlanLineSuggestZone(id);
        const hasBest = !usesSuggestButton
            && bestScore != null
            && score != null
            && bestScore > score;
        let value = score == null
            ? '-'
            : (hasBest ? `${score}/${bestScore}` : String(score));
        // While a line suggestion is open, show current → proposed snitt on that chip.
        if (
            usesSuggestButton
            && activeSuggest?.zoneId === id
            && activeSuggest.score != null
            && score != null
        ) {
            value = `${score}→${activeSuggest.score}`;
        } else if (
            usesSuggestButton
            && activeSuggest?.zoneId === id
            && activeSuggest.score != null
            && score == null
        ) {
            value = `–→${activeSuggest.score}`;
        }
        const troppMedian = troppMedians[id];
        const previousLabel = previousZones
            ? formatMatchGamePlanPitchXiPreviousLabel(
                {
                    opponent: previousZones.opponent,
                    dateLabel: previousZones.dateLabel,
                    [id]: previousScores[id]
                },
                id
            )
            : '';
        let title = previousLabel || '';
        if (hasBest) {
            const who = line.bestHint || line.bestNames || 'benk';
            const bestTitle = `${label}: ${score} nå, ${bestScore} med ${who}`;
            title = title ? `${title} · ${bestTitle}` : bestTitle;
        } else if (usesSuggestButton) {
            const suggestTitle = id === 'lag'
                ? 'Klikk for optimal starter-11 fra kamptroppen'
                : `Klikk for beste ${getMatchGamePlanLineSuggestZoneShortLabel(id)}-forslag fra kamptroppen`;
            title = title ? `${title} · ${suggestTitle}` : suggestTitle;
        }
        return {
            key: id,
            label,
            shortLabel,
            icon,
            value,
            tone: getMatchGamePlanPitchSamspillZoneTone(score, troppMedian),
            title,
            hasBest
        };
    });

    const activeSuggestZone = getMatchGamePlanLineSuggest(match)?.zoneId || '';

    return `
        <div class="match-game-plan-pitch-samspill-zones" data-pitch-samspill-zones aria-label="Samspillsnitt per linje">
            ${rows.map((row) => {
                const toneClass = row.tone && row.tone !== 'muted' ? ` is-${row.tone}` : '';
                const upgradeClass = row.hasBest ? ' has-upgrade' : '';
                const upgradeHtml = row.hasBest
                    ? `<i class="fa-solid fa-arrow-up match-game-plan-pitch-xi-upgrade" aria-hidden="true"></i>`
                    : '';
                const leadHtml = row.icon
                    ? `<i class="fa-solid ${escapeMatchHtml(row.icon)}" aria-hidden="true"></i>`
                    : `<span class="match-game-plan-pitch-samspill-zones-label">${escapeMatchHtml(row.shortLabel || row.label)}</span>`;
                const isSuggestable = isMatchGamePlanLineSuggestZone(row.key);
                const isSuggestActive = isSuggestable && activeSuggestZone === row.key;
                const rowClass = `match-game-plan-pitch-samspill-zones-row${toneClass}${upgradeClass}${
                    isSuggestable ? ' is-suggestable' : ''
                }${isSuggestActive ? ' is-suggest-active' : ''}`;
                const titleAttr = row.title ? ` title="${escapeMatchHtml(row.title)}"` : '';
                const bodyHtml = `
                    ${leadHtml}
                    <span data-pitch-samspill-zone="${escapeMatchHtml(row.key)}">${escapeMatchHtml(row.value)}</span>
                    ${upgradeHtml}
                `;
                if (isSuggestable) {
                    return `
                    <button
                        type="button"
                        class="${rowClass}"
                        data-pitch-samspill-suggest="${escapeMatchHtml(row.key)}"
                        aria-pressed="${isSuggestActive ? 'true' : 'false'}"
                        aria-label="${escapeMatchHtml(row.label)}: vis beste forslag"
                        ${titleAttr}
                        onclick="window.toggleMatchGamePlanLineSuggest('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(row.key)}')"
                    >
                        ${bodyHtml}
                    </button>
                `;
                }
                return `
                <span class="${rowClass}"${titleAttr} aria-label="${escapeMatchHtml(row.label)}">
                    ${bodyHtml}
                </span>
            `;
            }).join('')}
        </div>
    `;
}

function syncMatchGamePlanPitchSamspillZoneTotals(match) {
    const host = document.querySelector('.match-detail-lineup-pitch-wrap [data-pitch-samspill-zones]');
    if (!host || !match) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = buildMatchGamePlanPitchSamspillZoneTotalsHtml(match).trim();
    const next = wrapper.firstElementChild;
    if (next) host.replaceWith(next);
    syncMatchGamePlanLineSuggestUi(match);
}

function isMatchGamePlanLineSuggestZone(zoneId) {
    return zoneId === 'lag'
        || zoneId === 'angrep'
        || zoneId === 'midtbane'
        || zoneId === 'forsvar';
}

function getMatchGamePlanLineSuggestZoneShortLabel(zoneId) {
    if (zoneId === 'lag') return 'XI';
    if (zoneId === 'angrep') return 'A';
    if (zoneId === 'midtbane') return 'M';
    if (zoneId === 'forsvar') return 'F';
    return zoneId || '';
}

function getMatchGamePlanLineSuggestZoneFullLabel(zoneId) {
    if (zoneId === 'lag') return 'hele XI';
    if (zoneId === 'angrep') return 'angrep';
    if (zoneId === 'midtbane') return 'midtbane';
    if (zoneId === 'forsvar') return 'forsvar';
    return getMatchGamePlanLineSuggestZoneShortLabel(zoneId);
}

function getMatchGamePlanLineSuggestBarTitle(zoneId) {
    if (zoneId === 'lag') return 'Forslag XI';
    if (zoneId === 'angrep') return 'Forslag angrep';
    if (zoneId === 'midtbane') return 'Forslag midtbane';
    if (zoneId === 'forsvar') return 'Forslag forsvar';
    return `Forslag ${getMatchGamePlanLineSuggestZoneShortLabel(zoneId)}`;
}

function getMatchGamePlanLineSuggestEmptyFeedback(zoneId) {
    if (zoneId === 'lag') return 'Troppen har ingen sterkere XI akkurat nå.';
    const label = getMatchGamePlanLineSuggestZoneFullLabel(zoneId);
    return `Ingen sterkere ${label}-linje i troppen akkurat nå.`;
}

function showMatchGamePlanLineSuggestEmptyFeedback(match, zoneId) {
    clearMatchGamePlanLineSuggestPreview();
    const footer = document.querySelector('.match-detail-lineup-builder .match-game-plan-lineup-footer');
    const title = getMatchGamePlanLineSuggestBarTitle(zoneId);
    const message = getMatchGamePlanLineSuggestEmptyFeedback(zoneId);
    if (!footer) {
        setMatchDetailFeedback('[data-lineup-save-state]', message, 'pending', 3600);
        return;
    }

    document.querySelector('[data-line-suggest-bar]')?.remove();
    const wrap = document.createElement('div');
    wrap.innerHTML = `
        <div class="match-game-plan-line-suggest-bar is-empty" data-line-suggest-bar data-line-suggest-empty role="status" aria-live="polite">
            <div class="match-game-plan-line-suggest-main">
                <p class="match-game-plan-line-suggest-copy">
                    <strong>${escapeMatchHtml(title)}</strong>
                    <span class="match-game-plan-line-suggest-empty-msg">${escapeMatchHtml(message)}</span>
                </p>
            </div>
        </div>
    `.trim();
    const bar = wrap.firstElementChild;
    if (!bar) return;
    footer.prepend(bar);
    if (bar._emptyTimer) clearTimeout(bar._emptyTimer);
    bar._emptyTimer = setTimeout(() => {
        if (bar.isConnected) bar.remove();
    }, 3600);
}

function getMatchGamePlanLineSuggest(match) {
    if (!match?.id) return null;
    window.matchGamePlanLineSuggest = window.matchGamePlanLineSuggest || {};
    return window.matchGamePlanLineSuggest[match.id] || null;
}

function setMatchGamePlanLineSuggest(match, suggestion) {
    if (!match?.id) return;
    window.matchGamePlanLineSuggest = window.matchGamePlanLineSuggest || {};
    if (suggestion) window.matchGamePlanLineSuggest[match.id] = suggestion;
    else delete window.matchGamePlanLineSuggest[match.id];
}

function clearMatchGamePlanLineSuggest(match) {
    setMatchGamePlanLineSuggest(match, null);
}

function countMatchGamePlanLineupFilledSlots(lineup, slots) {
    return (slots || []).filter((posId) => Boolean(lineup?.[posId])).length;
}

function scoreMatchGamePlanLineupZoneSamspill(lineup, slots, options) {
    if (typeof window.collectSamspillLineupPairs !== 'function') return null;
    const slotSet = Array.isArray(slots) && slots.length ? new Set(slots) : null;
    const pairs = window.collectSamspillLineupPairs(lineup, options || {})
        .filter((pair) => !slotSet || (slotSet.has(pair.posA) && slotSet.has(pair.posB)));
    if (!pairs.length) return null;
    const raw = pairs.reduce((sum, pair) => sum + (Number(pair.score) || 0), 0) / pairs.length;
    return Math.round(raw);
}

function scoreMatchGamePlanLineupXiSamspill(lineup, options) {
    return scoreMatchGamePlanLineupZoneSamspill(lineup, null, options);
}

function isBetterMatchGamePlanLineSuggestion(candidate, currentBest) {
    if (!candidate) return false;
    if (!currentBest) return true;
    if (candidate.filled !== currentBest.filled) return candidate.filled > currentBest.filled;
    if (candidate.score == null) return false;
    if (currentBest.score == null) return true;
    return candidate.score > currentBest.score;
}

function buildMatchGamePlanLineSuggestSwap(player, posId, outgoing, fromPosId = '') {
    return {
        player,
        posId,
        fromPosId: fromPosId || '',
        outgoing: outgoing || null,
        playerName: getMatchGamePlanPlayerLastName(player),
        outgoingName: outgoing ? getMatchGamePlanPlayerLastName(outgoing) : ''
    };
}

function findMatchGamePlanPlayerSlotInLine(lineup, slots, player) {
    if (!player) return '';
    return (slots || []).find((posId) => matchGamePlanSamePlayer(lineup?.[posId], player)) || '';
}

function describeMatchGamePlanLineSuggestSwap(swap, formationId) {
    const posLabel = getMatchGamePlanPositionBadgeLabel(swap.posId, formationId);
    if (swap.fromPosId && swap.fromPosId !== swap.posId) {
        const fromLabel = getMatchGamePlanPositionBadgeLabel(swap.fromPosId, formationId);
        return `${swap.playerName} ${fromLabel} → ${posLabel}`;
    }
    if (!swap.outgoingName) return `${swap.playerName} inn på ${posLabel}`;
    return `${swap.playerName} inn på ${posLabel} for ${swap.outgoingName}`;
}

function buildMatchGamePlanLineupWithZoneAssignment(lineup, slots, assignment) {
    let next = cloneMatchGamePlanLineup(lineup);
    (slots || []).forEach((posId) => {
        next[posId] = null;
    });
    (slots || []).forEach((posId) => {
        const player = assignment?.[posId];
        if (player) next = assignMatchGamePlanDraftLineupPlayer(next, posId, player);
    });
    return next;
}

function diffMatchGamePlanZoneAssignment(lineup, slots, assignment, formationId) {
    const swaps = [];
    (slots || []).forEach((posId) => {
        const nextPlayer = assignment?.[posId] || null;
        const currentPlayer = lineup?.[posId] || null;
        if (matchGamePlanSamePlayer(nextPlayer, currentPlayer)) return;
        if (!nextPlayer) return;
        const fromPosId = findMatchGamePlanPlayerSlotInLine(lineup, slots, nextPlayer);
        swaps.push(buildMatchGamePlanLineSuggestSwap(nextPlayer, posId, currentPlayer, fromPosId));
    });
    return {
        swaps,
        summary: swaps.map((swap) => describeMatchGamePlanLineSuggestSwap(swap, formationId)).join(' · ')
    };
}

function collectMatchGamePlanLineSuggestCandidates(match, zoneId, lineup, slots) {
    const seen = new Set();
    const candidates = [];
    const pushPlayer = (player) => {
        if (!player || !isMatchGamePlanPlayerAvailableForSamspill(player, match)) return;
        const key = player.id || player.navn;
        if (!key || seen.has(key)) return;
        if (!(slots || []).some((posId) => playerFitsSamspillSlot(player, posId, match))) return;
        seen.add(key);
        candidates.push(player);
    };

    (slots || []).forEach((posId) => pushPlayer(lineup?.[posId]));
    // Whole attending pool (filtered by slot fit) so line suggests can pull across lines.
    getMatchDetailAttendingPlayers(match).forEach(pushPlayer);
    return candidates;
}

function getMatchGamePlanSuggestSlots(match, zoneId) {
    if (zoneId === 'lag') return getMatchGamePlanDraftPositionIds(match);
    return getMatchGamePlanSamspillZonePositions(match)[zoneId] || [];
}

function scoreMatchGamePlanSuggestPlacement(player, posId, assignment, connections, match, options) {
    let sum = 0;
    let count = 0;
    (connections || []).forEach(([posA, posB]) => {
        let otherPos = '';
        if (posA === posId) otherPos = posB;
        else if (posB === posId) otherPos = posA;
        else return;
        const other = assignment[otherPos];
        if (!other || typeof window.getDuoSamspill !== 'function') return;
        const samspill = window.getDuoSamspill(player, other, {
            ...options,
            posA: posId,
            posB: otherPos
        });
        const score = Number(samspill?.score);
        if (!Number.isFinite(score)) return;
        sum += score;
        count += 1;
    });
    if (count > 0) return sum / count;

    const form = Number(getMatchGamePlanPlayerForm(player, match)) || 0;
    const kampbidrag = getMatchGamePlanPlayerKampbidrag(player, match);
    return (form * 0.6) + (Math.min(40, Number(kampbidrag) || 0) * 1.1);
}

function buildGreedyMatchGamePlanXiAssignment(match, slots, candidates, options) {
    const formationId = options.formationId;
    const connections = typeof window.getMatchGamePlanSamspillConnections === 'function'
        ? window.getMatchGamePlanSamspillConnections(formationId)
        : [];
    const degree = Object.fromEntries(slots.map((posId) => [posId, 0]));
    connections.forEach(([posA, posB]) => {
        if (degree[posA] != null) degree[posA] += 1;
        if (degree[posB] != null) degree[posB] += 1;
    });
    const orderedSlots = [...slots].sort((left, right) => (degree[right] || 0) - (degree[left] || 0));
    const assignment = Object.fromEntries(slots.map((posId) => [posId, null]));
    let remaining = [...candidates];

    orderedSlots.forEach((posId) => {
        let bestPlayer = null;
        let bestScore = -Infinity;
        remaining.forEach((player) => {
            if (!playerFitsSamspillSlot(player, posId, match)) return;
            const score = scoreMatchGamePlanSuggestPlacement(
                player,
                posId,
                assignment,
                connections,
                match,
                options
            );
            if (score > bestScore) {
                bestScore = score;
                bestPlayer = player;
            }
        });
        if (!bestPlayer) return;
        assignment[posId] = bestPlayer;
        remaining = remaining.filter((player) => !matchGamePlanSamePlayer(player, bestPlayer));
    });

    return assignment;
}

function improveMatchGamePlanXiAssignment(match, slots, candidates, assignment, options) {
    let current = { ...assignment };
    let currentLineup = buildMatchGamePlanLineupWithZoneAssignment({}, slots, current);
    let currentFilled = countMatchGamePlanLineupFilledSlots(currentLineup, slots);
    let currentScore = scoreMatchGamePlanLineupXiSamspill(currentLineup, options);
    let improved = true;
    let guard = 0;

    while (improved && guard < 24) {
        improved = false;
        guard += 1;

        for (let i = 0; i < slots.length; i += 1) {
            for (let j = i + 1; j < slots.length; j += 1) {
                const posA = slots[i];
                const posB = slots[j];
                const playerA = current[posA];
                const playerB = current[posB];
                if (!playerA || !playerB) continue;
                if (!playerFitsSamspillSlot(playerA, posB, match)) continue;
                if (!playerFitsSamspillSlot(playerB, posA, match)) continue;
                const trial = { ...current, [posA]: playerB, [posB]: playerA };
                const trialLineup = buildMatchGamePlanLineupWithZoneAssignment({}, slots, trial);
                const trialFilled = countMatchGamePlanLineupFilledSlots(trialLineup, slots);
                const trialScore = scoreMatchGamePlanLineupXiSamspill(trialLineup, options);
                const candidate = { filled: trialFilled, score: trialScore };
                const baseline = { filled: currentFilled, score: currentScore };
                if (!isBetterMatchGamePlanLineSuggestion(candidate, baseline)) continue;
                current = trial;
                currentFilled = trialFilled;
                currentScore = trialScore;
                improved = true;
            }
        }

        slots.forEach((posId) => {
            const outgoing = current[posId];
            candidates.forEach((player) => {
                if (matchGamePlanSamePlayer(player, outgoing)) return;
                if (slots.some((otherPos) => matchGamePlanSamePlayer(current[otherPos], player))) return;
                if (!playerFitsSamspillSlot(player, posId, match)) return;
                const trial = { ...current, [posId]: player };
                const trialLineup = buildMatchGamePlanLineupWithZoneAssignment({}, slots, trial);
                const trialFilled = countMatchGamePlanLineupFilledSlots(trialLineup, slots);
                const trialScore = scoreMatchGamePlanLineupXiSamspill(trialLineup, options);
                const candidate = { filled: trialFilled, score: trialScore };
                const baseline = { filled: currentFilled, score: currentScore };
                if (!isBetterMatchGamePlanLineSuggestion(candidate, baseline)) return;
                current = trial;
                currentFilled = trialFilled;
                currentScore = trialScore;
                improved = true;
            });
        });
    }

    return current;
}

function summarizeMatchGamePlanSuggestSwaps(swaps, formationId) {
    if (!swaps.length) return '';
    const parts = swaps.map((swap) => describeMatchGamePlanLineSuggestSwap(swap, formationId));
    if (parts.length <= 4) return parts.join(' · ');
    return `${parts.length} endringer: ${parts.slice(0, 3).join(' · ')} · …`;
}

function finalizeMatchGamePlanSuggestResult(match, zoneId, slots, lineup, assignment, opts) {
    const unchanged = slots.every((posId) => matchGamePlanSamePlayer(lineup[posId], assignment[posId]));
    if (unchanged) return null;

    const trial = buildMatchGamePlanLineupWithZoneAssignment(lineup, slots, assignment);
    const filled = countMatchGamePlanLineupFilledSlots(trial, slots);
    const score = zoneId === 'lag'
        ? scoreMatchGamePlanLineupXiSamspill(trial, opts)
        : scoreMatchGamePlanLineupZoneSamspill(trial, slots, opts);
    const currentFilled = countMatchGamePlanLineupFilledSlots(lineup, slots);
    const currentScore = zoneId === 'lag'
        ? scoreMatchGamePlanLineupXiSamspill(lineup, opts)
        : scoreMatchGamePlanLineupZoneSamspill(lineup, slots, opts);
    const baseline = { filled: currentFilled, score: currentScore };
    const candidate = { filled, score };
    if (!isBetterMatchGamePlanLineSuggestion(candidate, baseline)) return null;

    const { swaps } = diffMatchGamePlanZoneAssignment(lineup, slots, assignment, opts.formationId);
    if (!swaps.length) return null;

    return {
        zoneId,
        slots: [...slots],
        formationId: opts.formationId,
        currentScore,
        currentFilled,
        score,
        filled,
        assignment,
        swaps,
        summary: summarizeMatchGamePlanSuggestSwaps(swaps, opts.formationId)
    };
}

function computeMatchGamePlanBestXiSuggestion(match) {
    const slots = getMatchGamePlanSuggestSlots(match, 'lag');
    if (!slots.length) return null;

    const lineup = cloneMatchGamePlanLineup(getMatchGamePlanDraftLineup(match));
    const formationId = getMatchGamePlanDraftFormation(match);
    const opts = {
        ...getMatchGamePlanSamspillFilter(match),
        formationId
    };
    const candidates = collectMatchGamePlanLineSuggestCandidates(match, 'lag', lineup, slots);
    if (!candidates.length) return null;

    const currentAssignment = Object.fromEntries(slots.map((posId) => [posId, lineup[posId] || null]));
    const greedyAssignment = buildGreedyMatchGamePlanXiAssignment(match, slots, candidates, opts);
    const improvedCurrent = improveMatchGamePlanXiAssignment(
        match,
        slots,
        candidates,
        currentAssignment,
        opts
    );
    const improvedGreedy = improveMatchGamePlanXiAssignment(
        match,
        slots,
        candidates,
        greedyAssignment,
        opts
    );

    const rank = (assignment) => {
        const trial = buildMatchGamePlanLineupWithZoneAssignment(lineup, slots, assignment);
        return {
            filled: countMatchGamePlanLineupFilledSlots(trial, slots),
            score: scoreMatchGamePlanLineupXiSamspill(trial, opts),
            assignment
        };
    };
    const bestSeed = [rank(improvedCurrent), rank(improvedGreedy)].reduce((best, item) => (
        isBetterMatchGamePlanLineSuggestion(item, best) ? item : best
    ));

    return finalizeMatchGamePlanSuggestResult(match, 'lag', slots, lineup, bestSeed.assignment, opts);
}

// Posisjons-sesong krever litt volum før snittet stoles på (unngår 1-kamps «spiss»/midt).
const MATCH_GAME_PLAN_LINE_STATS_SAMPLE_FULL = 3;
// Full kredit for posisjonsminutter rundt 8 × 75'.
const MATCH_GAME_PLAN_LINE_STATS_MINUTES_FULL = 600;

function isMatchGamePlanLineStatsSuggestZone(zoneId) {
    // A har egen fyllorden/score (SP→SH→VK→HK). M/F deler denne pathen.
    return zoneId === 'midtbane' || zoneId === 'forsvar';
}

function getMatchGamePlanLineStatsPosStat(player, posId) {
    if (!player || !posId) return null;
    const statsPosId = normalizeMatchGamePlanStatsPositionId(posId);
    return getPlayerPositionStatForPos(player, statsPosId)
        || (statsPosId !== posId ? getPlayerPositionStatForPos(player, posId) : null);
}

function playerFitsMatchGamePlanLineStatsSuggestSlot(player, posId, match) {
    if (playerFitsSamspillSlot(player, posId, match)) return true;
    const matches = Number(getMatchGamePlanLineStatsPosStat(player, posId)?.matches) || 0;
    // Midtbane: 1+ kamp på sloten (myk sample i score). Forsvar: 3+ for lesbart snitt.
    if (posId === 'OM' || posId === 'DM' || posId === 'PM') return matches >= 1;
    return matches >= MATCH_GAME_PLAN_LINE_STATS_SAMPLE_FULL;
}

function isMatchGamePlanPlayerLockedOutsideSuggestSlots(lineup, slots, player) {
    if (!player) return false;
    const slotSet = new Set(slots || []);
    return Object.entries(lineup || {}).some(([posId, lineupPlayer]) => (
        matchGamePlanSamePlayer(lineupPlayer, player) && !slotSet.has(posId)
    ));
}

function collectMatchGamePlanLineStatsSuggestCandidates(match, lineup, slots) {
    const seen = new Set();
    const candidates = [];
    const pushPlayer = (player, { allowOutsideLine = false } = {}) => {
        if (!player || !isMatchGamePlanPlayerAvailableForSamspill(player, match)) return;
        const key = player.id || player.navn;
        if (!key || seen.has(key)) return;
        // Ikke trekk spillere som allerede er satt utenfor denne linjen (f.eks. SP → PM).
        if (!allowOutsideLine && isMatchGamePlanPlayerLockedOutsideSuggestSlots(lineup, slots, player)) {
            return;
        }
        if (!(slots || []).some((posId) => playerFitsMatchGamePlanLineStatsSuggestSlot(player, posId, match))) {
            return;
        }
        seen.add(key);
        candidates.push(player);
    };

    // Spillere allerede på linjen kan omrokkere; øvrige må være ledige.
    (slots || []).forEach((posId) => pushPlayer(lineup?.[posId], { allowOutsideLine: true }));
    getMatchDetailAttendingPlayers(match).forEach((player) => pushPlayer(player));
    return candidates;
}

function getMatchGamePlanLineStatsSlotPlayerScore(player, posId, match, seasonStat = null, zoneId = '') {
    if (!player || !posId) {
        return {
            tier: 1,
            score: 0,
            season: 0,
            form: 0,
            posForm: 0,
            snittBidrag: 0,
            matches: 0,
            qualifies: false,
            kampSharePct: 0
        };
    }

    const posStat = getMatchGamePlanLineStatsPosStat(player, posId);
    const seasonStatResolved = seasonStat || getMatchGamePlanPlayerSeasonStat(player, match);
    const season = posStat?.matches > 0
        ? Number(computeMatchGamePlanPositionSeason(posStat, seasonStatResolved)) || 0
        : 0;
    const form = Number(getMatchGamePlanPlayerForm(player, match)) || 0;
    const matches = Number(posStat?.matches) || 0;
    const snittBidrag = matches > 0 ? getMatchGamePlanSnittBidrag(posStat) : 0;
    const bestKampbonus = Number(seasonStatResolved?.bestKampbonus) || 0;
    const snittBidragScore = snittBidrag > 0
        ? (bestKampbonus > 0
            ? Math.max(0, Math.min(100, (snittBidrag / bestKampbonus) * 100))
            : Math.max(0, Math.min(100, ((snittBidrag - 5) / 35) * 100)))
        : 0;
    const minutes = Math.max(0, Math.floor(Number(posStat?.minutes) || 0));
    const snittBors = (Number(posStat?.ratingsCount) || 0) > 0
        ? (Number(posStat.ratingsSum) || 0) / Number(posStat.ratingsCount)
        : 0;
    const borsScore = snittBors > 0 ? Math.max(0, Math.min(100, snittBors * 10)) : 0;
    const posForm = posStat?.entries?.length
        ? Number(computeMatchGamePlanPositionForm(posStat.entries)) || 0
        : 0;
    const matchesScore = Math.max(0, Math.min(100, (matches / 8) * 100));
    const minutesScore = Math.max(
        0,
        Math.min(100, (minutes / MATCH_GAME_PLAN_LINE_STATS_MINUTES_FULL) * 100)
    );
    const kampSharePct = Number(seasonStatResolved?.kampSharePct) || 0;
    const qualifies = typeof window.playerMeetsKampShareThreshold === 'function'
        ? window.playerMeetsKampShareThreshold({ kampSharePct })
        : kampSharePct >= 50;
    // 1 kamp → 1/3 posisjonsvekt, 2 → 2/3, 3+ → full.
    const sampleFactor = matches <= 0
        ? 0
        : Math.min(1, matches / MATCH_GAME_PLAN_LINE_STATS_SAMPLE_FULL);
    let sampleOk = matches >= MATCH_GAME_PLAN_LINE_STATS_SAMPLE_FULL;
    let relaxSampleTier = false;
    let relaxQualifiesTier = false;

    let score;
    if (zoneId === 'forsvar' && posId === 'GK') {
        // GK: kvalitet/form først. Kampandel-terskel treffer nye keepere feil (Smerud).
        // Treffer: Maximillian > Sebastian > (nødinnhopp som Skogstad sist).
        score = getMatchGamePlanGoalkeeperSlotScore(player, {
            match,
            season,
            snittBidragScore,
            posForm,
            borsScore,
            form,
            matches
        });
        relaxSampleTier = true;
        relaxQualifiesTier = true;
        sampleOk = matches > 0;
    } else if (zoneId === 'midtbane' && posId === 'PM') {
        // PM: kvalitet først (bidrag/pos-form), myk √-sample, OM/DM-fyll + playmaker-bonus.
        // Treffer ønsket rekkefølge: Gundersen > Skonnord > Sixten > Hjelle > Laheld > Pizzaro > Dyrhof.
        score = getMatchGamePlanPlaymakerSlotScore(player, {
            match,
            posStat,
            snittBidragScore,
            posForm,
            borsScore,
            form,
            matches,
            minutes,
            bestKampbonus
        });
        relaxSampleTier = true;
        sampleOk = matches > 0;
    } else if (zoneId === 'midtbane' && posId === 'OM') {
        // OM: volum + kvalitet (minutter tungt), myk √-sample, OM-pref.
        // Treffer ønsket rekkefølge: Hjelle > Laheld > Dyrhof.
        score = getMatchGamePlanOffensiveMidSlotScore(player, {
            match,
            snittBidragScore,
            posForm,
            borsScore,
            form,
            matches,
            minutes
        });
        relaxSampleTier = true;
        sampleOk = matches > 0;
    } else if (zoneId === 'midtbane' && posId === 'DM') {
        // DM: kvalitet + midt-XP, pos1-DM-bonus, myk √-sample.
        // Treffer: Hjelle > Laheld > Kahrs > Nyland > Gundersen > Pizzaro.
        score = getMatchGamePlanDefensiveMidSlotScore(player, {
            match,
            snittBidragScore,
            posForm,
            borsScore,
            form,
            matches,
            minutes,
            bestKampbonus
        });
        relaxSampleTier = true;
        sampleOk = matches > 0;
    } else if (zoneId === 'midtbane') {
        // Fallback midtbane (skal ikke treffes for OM/DM/PM).
        score = Math.round((
            snittBidragScore * sampleFactor * 0.25
            + posForm * sampleFactor * 0.20
            + minutesScore * sampleFactor * 0.15
            + borsScore * sampleFactor * 0.15
            + matchesScore * 0.10
            + form * 0.15
        ) * 10) / 10;
    } else if (zoneId === 'forsvar' && posId === 'HMS') {
        // HS: sesong/kvalitet + HS-volum, CB-fyll uten HS-kamper, myk √-sample.
        // Treffer: Kristoffer A > Gundersen > Knutsen > Brunstad > Kahrs.
        score = getMatchGamePlanRightCenterBackSlotScore(player, {
            match,
            season,
            snittBidragScore,
            posForm,
            borsScore,
            form,
            matches,
            minutes,
            bestKampbonus
        });
        relaxSampleTier = true;
        sampleOk = matches > 0;
    } else if (zoneId === 'forsvar' && posId === 'VMS') {
        // VS: speilvendt av HS — venstre fot, form tungt, HMS/MS-fyll.
        // Treffer: Kahrs > Kristoffer A > Nyland > Knutsen > Brunstad > Strai.
        score = getMatchGamePlanLeftCenterBackSlotScore(player, {
            match,
            season,
            snittBidragScore,
            posForm,
            borsScore,
            form,
            matches,
            minutes,
            bestKampbonus
        });
        relaxSampleTier = true;
        sampleOk = matches > 0;
    } else if (zoneId === 'forsvar' && posId === 'MS') {
        // MS: CB-kvalitet først (få har MS-kamper), primærside + liten MS-bonus.
        // Treffer: Kahrs > Kristoffer A > Knutsen > Gundersen > Nyland > Brunstad.
        score = getMatchGamePlanMiddleCenterBackSlotScore(player, {
            match,
            season,
            snittBidragScore,
            posForm,
            borsScore,
            form,
            matches,
            minutes,
            bestKampbonus
        });
        relaxSampleTier = true;
        sampleOk = matches > 0;
    } else {
        // F (øvrige): 70 % posisjons-sesong + 30 % total form.
        const effectiveSeason = season * sampleFactor;
        score = Math.round((effectiveSeason * 0.7 + form * 0.3) * 10) / 10;
    }

    return {
        tier: qualifies ? 0 : 1,
        score,
        season,
        effectiveSeason: Math.round(season * sampleFactor * 10) / 10,
        form,
        posForm,
        snittBidrag: Math.round(snittBidrag * 10) / 10,
        snittBidragScore: Math.round(snittBidragScore * 10) / 10,
        snittBors: Math.round(snittBors * 10) / 10,
        matches,
        minutes,
        matchesScore: Math.round(matchesScore * 10) / 10,
        minutesScore: Math.round(minutesScore * 10) / 10,
        sampleOk,
        relaxSampleTier,
        relaxQualifiesTier,
        qualifies,
        kampSharePct
    };
}

function getMatchGamePlanGoalkeeperSlotScore(player, parts) {
    const {
        season = 0,
        snittBidragScore = 0,
        posForm = 0,
        borsScore = 0,
        form = 0,
        matches = 0
    } = parts || {};
    const { pos1 } = readSuggestionPositions(player, parts);

    // Myk sample; 1-kamps nødløsning (trener/innhopp) dempes ekstra.
    const sample = matches > 0 ? Math.min(1, Math.sqrt(matches / 3)) : 0;
    const emergencyFactor = matches === 1 ? 0.55 : 1;
    const gkQuality = (
        season * 0.35
        + snittBidragScore * 0.25
        + posForm * 0.25
        + borsScore * 0.15
    );
    const pref = pos1 === 'Keeper' ? 4 : 0;

    return Math.round((
        sample * emergencyFactor * gkQuality * 0.72
        + form * 0.22
        + pref
    ) * 10) / 10;
}

function getMatchGamePlanPlaymakerSlotScore(player, parts) {
    const {
        snittBidragScore = 0,
        posForm = 0,
        borsScore = 0,
        form = 0,
        matches = 0,
        minutes = 0,
        bestKampbonus = 0
    } = parts || {};
    const { pos1, pos2 } = readSuggestionPositions(player, parts);

    // Myk sample: 1 kamp ≈ 0.58, 3+ = 1 (kvalitet kan vinne over rent volum).
    const sample = matches > 0 ? Math.min(1, Math.sqrt(matches / 3)) : 0;
    const minutesScore = Math.max(0, Math.min(100, (minutes / 450) * 100));
    const matchesScore = Math.max(0, Math.min(100, (matches / 6) * 100));
    const pmQuality = (
        snittBidragScore * 0.40
        + posForm * 0.35
        + borsScore * 0.15
        + minutesScore * 0.05
        + matchesScore * 0.05
    );

    // Når PM-volum er tynt: fyll med OM/DM-erfaring (Hjelle), ikke motsatt for sterke PM-profiler.
    let midMatches = 0;
    let midMinutes = 0;
    let midPoints = 0;
    ['OM', 'DM', 'PM'].forEach((midPosId) => {
        const row = getMatchGamePlanLineStatsPosStat(player, midPosId);
        if (!(row?.matches > 0)) return;
        midMatches += Number(row.matches) || 0;
        midMinutes += Number(row.minutes) || 0;
        midPoints += Number(row.points) || 0;
    });
    const midBidrag = midMatches > 0 ? midPoints / midMatches : 0;
    const midBidragScore = midBidrag > 0
        ? (bestKampbonus > 0
            ? Math.max(0, Math.min(100, (midBidrag / bestKampbonus) * 100))
            : Math.max(0, Math.min(100, ((midBidrag - 5) / 35) * 100)))
        : 0;
    const midMinutesScore = Math.max(0, Math.min(100, (midMinutes / 900) * 100));
    const midFill = (1 - sample) * (
        midBidragScore * 0.55 + midMinutesScore * 0.45
    ) * 0.45;

    const prefPM = pos1 === 'Playmaker' || pos2 === 'Playmaker';
    const pref = prefPM ? 6 : 0;

    return Math.round((sample * pmQuality * 0.70 + midFill + form * 0.18 + pref) * 10) / 10;
}

function getMatchGamePlanOffensiveMidSlotScore(player, parts) {
    const {
        snittBidragScore = 0,
        posForm = 0,
        borsScore = 0,
        form = 0,
        matches = 0,
        minutes = 0
    } = parts || {};
    const { pos1, pos2 } = readSuggestionPositions(player, parts);

    // Myk sample: 1 kamp ≈ 0.58, 3+ = 1. Minutter veier tyngre enn på PM (OM-arbeidshest).
    const sample = matches > 0 ? Math.min(1, Math.sqrt(matches / 3)) : 0;
    const minutesScore = Math.max(0, Math.min(100, (minutes / 750) * 100));
    const matchesScore = Math.max(0, Math.min(100, (matches / 8) * 100));
    const omQuality = (
        snittBidragScore * 0.30
        + posForm * 0.25
        + borsScore * 0.15
        + minutesScore * 0.20
        + matchesScore * 0.10
    );
    const prefOM = pos1 === 'Offensiv midtbane' || pos2 === 'Offensiv midtbane';
    const pref = prefOM ? 4 : 0;

    return Math.round((sample * omQuality * 0.72 + form * 0.16 + pref) * 10) / 10;
}

// Stopper-fot: HS høyre / VS venstre (åpen kropp mot sidelinje).
const MATCH_GAME_PLAN_CB_FOOT_BONUS = 6;
const MATCH_GAME_PLAN_CB_FOOT_PENALTY = 4;

function getMatchGamePlanCenterBackFootAdjust(player, preferredFoot) {
    const foot = String(player?.fot || '').trim();
    if (!foot) return 0;
    if (foot === preferredFoot || foot === 'Begge') return MATCH_GAME_PLAN_CB_FOOT_BONUS;
    if (foot === 'Høyre' || foot === 'Venstre') return -MATCH_GAME_PLAN_CB_FOOT_PENALTY;
    return 0;
}

function getMatchGamePlanRightCenterBackFootAdjust(player) {
    return getMatchGamePlanCenterBackFootAdjust(player, 'Høyre');
}

function getMatchGamePlanLeftCenterBackFootAdjust(player) {
    return getMatchGamePlanCenterBackFootAdjust(player, 'Venstre');
}

function getMatchGamePlanCenterBackCrossBoost(player, posId, bestKampbonus = 0) {
    const posStat = getMatchGamePlanLineStatsPosStat(player, posId);
    const matchesN = Number(posStat?.matches) || 0;
    if (matchesN <= 0) {
        return { sample: 0, quality: 0 };
    }
    const minutes = Math.max(0, Math.floor(Number(posStat?.minutes) || 0));
    const snittBidrag = getMatchGamePlanSnittBidrag(posStat);
    const bidScore = snittBidrag > 0
        ? (bestKampbonus > 0
            ? Math.max(0, Math.min(100, (snittBidrag / bestKampbonus) * 100))
            : Math.max(0, Math.min(100, ((snittBidrag - 5) / 35) * 100)))
        : 0;
    const minFull = posId === 'MS' ? 400 : 600;
    const minutesScore = Math.max(0, Math.min(100, (minutes / minFull) * 100));
    const quality = posId === 'MS'
        ? bidScore * 0.65 + minutesScore * 0.35
        : bidScore * 0.55 + minutesScore * 0.45;
    return {
        sample: Math.min(1, Math.sqrt(matchesN / 3)),
        quality
    };
}

function getMatchGamePlanRightCenterBackSlotScore(player, parts) {
    const {
        season = 0,
        snittBidragScore = 0,
        posForm = 0,
        borsScore = 0,
        form = 0,
        matches = 0,
        minutes = 0,
        bestKampbonus = 0
    } = parts || {};
    const { pos1, pos2 } = readSuggestionPositions(player, parts);

    const pos1HS = pos1 === 'Høyre stopper';
    const pos2HS = pos2 === 'Høyre stopper';
    const posVS = pos1 === 'Venstre stopper' || pos2 === 'Venstre stopper';
    const footAdjust = getMatchGamePlanRightCenterBackFootAdjust(player);

    let cbMatches = 0;
    let cbMinutes = 0;
    let cbPoints = 0;
    ['VMS', 'MS', 'HMS'].forEach((cbPosId) => {
        const row = getMatchGamePlanLineStatsPosStat(player, cbPosId);
        if (!(row?.matches > 0)) return;
        cbMatches += Number(row.matches) || 0;
        cbMinutes += Number(row.minutes) || 0;
        cbPoints += Number(row.points) || 0;
    });
    const cbBidrag = cbMatches > 0 ? cbPoints / cbMatches : 0;
    const cbBidragScore = cbBidrag > 0
        ? (bestKampbonus > 0
            ? Math.max(0, Math.min(100, (cbBidrag / bestKampbonus) * 100))
            : Math.max(0, Math.min(100, ((cbBidrag - 5) / 35) * 100)))
        : 0;
    const cbMinutesScore = Math.max(0, Math.min(100, (cbMinutes / 1000) * 100));
    const cbXP = cbBidragScore * 0.55 + cbMinutesScore * 0.45;

    // Uten HS-kamper: CB-fyll (Kahrs fra VS) — ikke konkurrere med ekte HS-prøver.
    if (matches <= 0) {
        const cbZeroMin = Math.max(0, Math.min(100, (cbMinutes / 900) * 100));
        const cbFill = (cbBidragScore * 0.6 + cbZeroMin * 0.4) * 0.45;
        const pref = (posVS ? 3 : 0) + (pos1HS || pos2HS ? 2 : 0);
        return Math.round((cbFill + form * 0.12 + pref + footAdjust) * 10) / 10;
    }

    const sample = Math.min(1, Math.sqrt(matches / 3));
    const minutesScore = Math.max(0, Math.min(100, (minutes / 800) * 100));
    const matchesScore = Math.max(0, Math.min(100, (matches / 8) * 100));
    // Sesong tungt, deretter bidrag; volum lett men nok til Gundersen > Knutsen.
    const hsQuality = (
        season * 0.458
        + snittBidragScore * 0.208
        + posForm * 0.100
        + borsScore * 0.067
        + minutesScore * 0.100
        + matchesScore * 0.067
    );
    const cbTerm = sample * cbXP * 0.12 + (1 - sample) * cbXP * 0.55;
    const pref = (pos1HS ? 3 : 0) + (pos2HS && !pos1HS ? 2 : 0) + (posVS && !pos1HS && !pos2HS ? 3 : 0);

    return Math.round((sample * hsQuality * 0.75 + cbTerm + form * 0.18 + pref + footAdjust) * 10) / 10;
}

function getMatchGamePlanMiddleCenterBackSlotScore(player, parts) {
    const {
        season = 0,
        snittBidragScore = 0,
        posForm = 0,
        borsScore = 0,
        form = 0,
        matches = 0,
        minutes = 0,
        bestKampbonus = 0
    } = parts || {};
    const { pos1 } = readSuggestionPositions(player, parts);

    const pos1Stop = pos1 === 'Venstre stopper' || pos1 === 'Høyre stopper';
    let cbMatches = 0;
    let cbMinutes = 0;
    let cbPoints = 0;
    ['VMS', 'MS', 'HMS'].forEach((cbPosId) => {
        const row = getMatchGamePlanLineStatsPosStat(player, cbPosId);
        if (!(row?.matches > 0)) return;
        cbMatches += Number(row.matches) || 0;
        cbMinutes += Number(row.minutes) || 0;
        cbPoints += Number(row.points) || 0;
    });
    const cbBidrag = cbMatches > 0 ? cbPoints / cbMatches : 0;
    const cbBidragScore = cbBidrag > 0
        ? (bestKampbonus > 0
            ? Math.max(0, Math.min(100, (cbBidrag / bestKampbonus) * 100))
            : Math.max(0, Math.min(100, ((cbBidrag - 5) / 35) * 100)))
        : 0;
    // Kvalitet tungt (Gundersen har volum men lavt snittbidrag).
    const cbMinutesScore = Math.max(0, Math.min(100, (cbMinutes / 850) * 100));
    const cbMatchesScore = Math.max(0, Math.min(100, (cbMatches / 10) * 100));
    const cbXP = cbBidragScore * 0.85 + cbMinutesScore * 0.0975 + cbMatchesScore * 0.0525;

    const sideQuality = (posId) => {
        const boost = getMatchGamePlanCenterBackCrossBoost(player, posId, bestKampbonus);
        // Cross-boost bruker MS-minFull 400; for VS/HS-side på MS vil vi ha 800-skala.
        if (posId === 'MS') return boost;
        const row = getMatchGamePlanLineStatsPosStat(player, posId);
        const sideMatches = Number(row?.matches) || 0;
        if (sideMatches <= 0) return { sample: 0, quality: 0, matches: 0 };
        const sideMinutes = Math.max(0, Math.floor(Number(row?.minutes) || 0));
        const snittBidrag = getMatchGamePlanSnittBidrag(row);
        const bidScore = snittBidrag > 0
            ? (bestKampbonus > 0
                ? Math.max(0, Math.min(100, (snittBidrag / bestKampbonus) * 100))
                : Math.max(0, Math.min(100, ((snittBidrag - 5) / 35) * 100)))
            : 0;
        const minutesScore = Math.max(0, Math.min(100, (sideMinutes / 800) * 100));
        return {
            sample: Math.min(1, Math.sqrt(sideMatches / 3)),
            quality: bidScore * 0.55 + minutesScore * 0.45,
            matches: sideMatches
        };
    };
    const vms = sideQuality('VMS');
    const hms = sideQuality('HMS');
    const primary = Math.max(vms.sample * vms.quality, hms.sample * hms.quality);
    const secondary = Math.min(vms.sample * vms.quality, hms.sample * hms.quality);
    const sideXP = primary * 0.90 + secondary * 0.10;
    const primaryMatches = Math.min(8, Math.max(vms.matches || 0, hms.matches || 0));

    const sample = matches > 0 ? Math.min(1, Math.sqrt(matches / 3)) : 0;
    const msQuality = matches > 0
        ? (
            season * 0.40
            + snittBidragScore * 0.30
            + posForm * 0.20
            + borsScore * 0.10
        )
        : 0;
    const pref = pos1Stop ? 3 : 0;

    return Math.round((
        cbXP * 0.60
        + sideXP * 0.35
        + sample * msQuality * 0.08
        + form * 0.38
        + pref
        + primaryMatches
    ) * 10) / 10;
}

function getMatchGamePlanLeftCenterBackSlotScore(player, parts) {
    const {
        season = 0,
        snittBidragScore = 0,
        posForm = 0,
        borsScore = 0,
        form = 0,
        matches = 0,
        minutes = 0,
        bestKampbonus = 0
    } = parts || {};
    const { pos1, pos2 } = readSuggestionPositions(player, parts);

    const pos1VS = pos1 === 'Venstre stopper';
    const pos2VS = pos2 === 'Venstre stopper';
    const posHS = pos1 === 'Høyre stopper' || pos2 === 'Høyre stopper';
    const footAdjust = getMatchGamePlanLeftCenterBackFootAdjust(player);

    let cbMatches = 0;
    let cbMinutes = 0;
    let cbPoints = 0;
    ['VMS', 'MS', 'HMS'].forEach((cbPosId) => {
        const row = getMatchGamePlanLineStatsPosStat(player, cbPosId);
        if (!(row?.matches > 0)) return;
        cbMatches += Number(row.matches) || 0;
        cbMinutes += Number(row.minutes) || 0;
        cbPoints += Number(row.points) || 0;
    });
    const cbBidrag = cbMatches > 0 ? cbPoints / cbMatches : 0;
    const cbBidragScore = cbBidrag > 0
        ? (bestKampbonus > 0
            ? Math.max(0, Math.min(100, (cbBidrag / bestKampbonus) * 100))
            : Math.max(0, Math.min(100, ((cbBidrag - 5) / 35) * 100)))
        : 0;
    const cbMinutesScore = Math.max(0, Math.min(100, (cbMinutes / 1000) * 100));
    const cbXP = cbBidragScore * 0.55 + cbMinutesScore * 0.45;
    const msBoost = getMatchGamePlanCenterBackCrossBoost(player, 'MS', bestKampbonus);
    const hmsBoost = getMatchGamePlanCenterBackCrossBoost(player, 'HMS', bestKampbonus);

    if (matches <= 0) {
        const cbFill = cbXP * 0.4;
        const pref = (posHS ? 2 : 0) + (pos1VS || pos2VS ? 2 : 0);
        return Math.round((
            cbFill
            + msBoost.sample * msBoost.quality * 0.06
            + hmsBoost.sample * hmsBoost.quality * 0.24
            + form * 0.12
            + pref
            + footAdjust
        ) * 10) / 10;
    }

    const sample = Math.min(1, Math.sqrt(matches / 3));
    const minutesScore = Math.max(0, Math.min(100, (minutes / 800) * 100));
    const matchesScore = Math.max(0, Math.min(100, (matches / 8) * 100));
    // Form tungt (Kristoffer > Nyland); HMS-fyll hjelper høyrebente HS-profiler på VS.
    const vsQuality = (
        season * 0.455
        + snittBidragScore * 0.164
        + posForm * 0.109
        + borsScore * 0.073
        + minutesScore * 0.109
        + matchesScore * 0.091
    );
    const cbTerm = sample * cbXP * 0.25 + (1 - sample) * cbXP * 0.40;
    const pref = (pos1VS ? 8 : 0)
        + (pos2VS && !pos1VS ? 3 : 0)
        + (posHS && !pos1VS && !pos2VS ? 1 : 0);

    return Math.round((
        sample * vsQuality * 0.62
        + cbTerm
        + msBoost.sample * msBoost.quality * 0.06
        + hmsBoost.sample * hmsBoost.quality * 0.24
        + form * 0.44
        + pref
        + footAdjust
    ) * 10) / 10;
}

function getMatchGamePlanDefensiveMidSlotScore(player, parts) {
    const {
        snittBidragScore = 0,
        posForm = 0,
        borsScore = 0,
        form = 0,
        matches = 0,
        minutes = 0,
        bestKampbonus = 0
    } = parts || {};
    const { pos1, pos2 } = readSuggestionPositions(player, parts);

    const pos1DM = pos1 === 'Defensiv midtbane';
    const pos2DM = pos2 === 'Defensiv midtbane';
    const prefOM = pos1 === 'Offensiv midtbane' || pos2 === 'Offensiv midtbane';
    const prefPM = pos1 === 'Playmaker' || pos2 === 'Playmaker';
    const pref = (pos1DM ? 8 : 0)
        + (pos2DM && !pos1DM ? 2 : 0)
        + ((prefOM || prefPM) && !pos1DM && !pos2DM ? 5 : 0);

    // Uten DM-kamper: ikke la OM/PM-XP stjele DM-plassen.
    if (matches <= 0) {
        return Math.round((form * 0.08 + pref) * 10) / 10;
    }

    const sample = Math.min(1, Math.sqrt(matches / 3));
    const minutesScore = Math.max(0, Math.min(100, (minutes / 500) * 100));
    const matchesScore = Math.max(0, Math.min(100, (matches / 6) * 100));
    // Kvalitet tungt; volum lett (Pizzaro skal ikke vinne på minutter alene).
    const dmQuality = (
        snittBidragScore * 0.476
        + posForm * 0.333
        + borsScore * 0.114
        + minutesScore * 0.038
        + matchesScore * 0.038
    );

    let midMatches = 0;
    let midMinutes = 0;
    let midPoints = 0;
    ['OM', 'DM', 'PM'].forEach((midPosId) => {
        const row = getMatchGamePlanLineStatsPosStat(player, midPosId);
        if (!(row?.matches > 0)) return;
        midMatches += Number(row.matches) || 0;
        midMinutes += Number(row.minutes) || 0;
        midPoints += Number(row.points) || 0;
    });
    const midBidrag = midMatches > 0 ? midPoints / midMatches : 0;
    const midBidragScore = midBidrag > 0
        ? (bestKampbonus > 0
            ? Math.max(0, Math.min(100, (midBidrag / bestKampbonus) * 100))
            : Math.max(0, Math.min(100, ((midBidrag - 5) / 35) * 100)))
        : 0;
    const midMinutesScore = Math.max(0, Math.min(100, (midMinutes / 1000) * 100));
    const midMatchesScore = Math.max(0, Math.min(100, (midMatches / 10) * 100));
    const midXP = midBidragScore * 0.50 + midMinutesScore * 0.35 + midMatchesScore * 0.15;
    // Tynt DM-volum → mer midt-XP (Laheld); tykt volum → mindre (Kahrs/Pizzaro).
    const midTerm = sample * midXP * 0.15 + (1 - sample) * midXP * 0.85;

    return Math.round((sample * dmQuality * 0.62 + midTerm + form * 0.08 + pref) * 10) / 10;
}

function compareMatchGamePlanLineStatsSlotCandidates(left, right) {
    // GK: nye keepere kan ha lav kampandel — ikke la 50 %-terskelen overstyre.
    const relaxQualifies = left?.meta?.relaxQualifiesTier || right?.meta?.relaxQualifiesTier;
    if (!relaxQualifies && Boolean(left?.meta?.qualifies) !== Boolean(right?.meta?.qualifies)) {
        return left?.meta?.qualifies ? -1 : 1;
    }
    // Myk sample i scoren (PM/OM/DM/GK/CB) — ikke hard 3-kampsterskel her.
    const relaxSample = left?.meta?.relaxSampleTier || right?.meta?.relaxSampleTier;
    if (!relaxSample && Boolean(left?.meta?.sampleOk) !== Boolean(right?.meta?.sampleOk)) {
        return left?.meta?.sampleOk ? -1 : 1;
    }
    const scoreDelta = (Number(right?.meta?.score) || 0) - (Number(left?.meta?.score) || 0);
    if (scoreDelta) return scoreDelta;
    const minutesDelta = (Number(right?.meta?.minutes) || 0) - (Number(left?.meta?.minutes) || 0);
    if (minutesDelta) return minutesDelta;
    const matchDelta = (Number(right?.meta?.matches) || 0) - (Number(left?.meta?.matches) || 0);
    if (matchDelta) return matchDelta;
    return String(left?.player?.navn || '').localeCompare(
        String(right?.player?.navn || ''),
        'nb',
        { sensitivity: 'base' }
    );
}

function scoreMatchGamePlanLineStatsAssignment(assignment, slots, match, seasonStatByKey = null, zoneId = '') {
    let filled = 0;
    let qualified = 0;
    let scoreSum = 0;

    (slots || []).forEach((posId) => {
        const player = assignment?.[posId];
        if (!player) return;
        filled += 1;
        const key = player.id || player.navn || '';
        const seasonStat = seasonStatByKey && key ? seasonStatByKey.get(key) : null;
        const meta = getMatchGamePlanLineStatsSlotPlayerScore(player, posId, match, seasonStat, zoneId);
        if (meta.qualifies) qualified += 1;
        scoreSum += Number(meta.score) || 0;
    });

    return { filled, qualified, scoreSum };
}

function isBetterMatchGamePlanLineStatsSuggestion(candidate, baseline) {
    if (!candidate) return false;
    if (!baseline) return true;
    if (candidate.filled !== baseline.filled) return candidate.filled > baseline.filled;
    if (candidate.qualified !== baseline.qualified) return candidate.qualified > baseline.qualified;
    return candidate.scoreSum > baseline.scoreSum;
}

function getMatchGamePlanDefenceFillOrder(slots) {
    // GK først, deretter VS → HS → MS (øvrige VB/HB beholder relativ rekkefølge).
    const preferred = ['GK', 'VMS', 'HMS', 'MS'];
    const present = new Set(slots || []);
    const ordered = preferred.filter((posId) => present.has(posId));
    (slots || []).forEach((posId) => {
        if (!ordered.includes(posId)) ordered.push(posId);
    });
    return ordered;
}

function getMatchGamePlanMidfieldFillOrder(slots) {
    // PM først, deretter OM, deretter DM.
    const preferred = ['PM', 'OM', 'DM'];
    const present = new Set(slots || []);
    const ordered = preferred.filter((posId) => present.has(posId));
    (slots || []).forEach((posId) => {
        if (!ordered.includes(posId)) ordered.push(posId);
    });
    return ordered;
}

function computeMatchGamePlanBestLineStatsSuggestion(match, zoneId) {
    if (!isMatchGamePlanLineStatsSuggestZone(zoneId)) return null;

    const slots = getMatchGamePlanSuggestSlots(match, zoneId);
    if (!slots.length) return null;
    const fillOrder = zoneId === 'forsvar'
        ? getMatchGamePlanDefenceFillOrder(slots)
        : (zoneId === 'midtbane'
            ? getMatchGamePlanMidfieldFillOrder(slots)
            : slots);

    const lineup = cloneMatchGamePlanLineup(getMatchGamePlanDraftLineup(match));
    const formationId = getMatchGamePlanDraftFormation(match);
    const opts = {
        ...getMatchGamePlanSamspillFilter(match),
        formationId
    };
    const candidates = collectMatchGamePlanLineStatsSuggestCandidates(match, lineup, slots);
    if (!candidates.length) return null;

    const seasonStatByKey = new Map();
    const rememberSeasonStat = (player) => {
        const key = player?.id || player?.navn || '';
        if (!key || seasonStatByKey.has(key)) return;
        seasonStatByKey.set(key, getMatchGamePlanPlayerSeasonStat(player, match));
    };
    candidates.forEach(rememberSeasonStat);
    slots.forEach((posId) => rememberSeasonStat(lineup[posId]));

    const assignment = Object.fromEntries(slots.map((posId) => [posId, null]));
    let remaining = [...candidates];

    fillOrder.forEach((posId) => {
        const ranked = remaining
            .filter((player) => playerFitsMatchGamePlanLineStatsSuggestSlot(player, posId, match))
            .map((player) => ({
                player,
                meta: getMatchGamePlanLineStatsSlotPlayerScore(
                    player,
                    posId,
                    match,
                    seasonStatByKey.get(player.id || player.navn || ''),
                    zoneId
                )
            }))
            .sort(compareMatchGamePlanLineStatsSlotCandidates);
        const best = ranked[0];
        if (!best?.player) return;
        assignment[posId] = best.player;
        remaining = remaining.filter((player) => !matchGamePlanSamePlayer(player, best.player));
    });

    const unchanged = slots.every((posId) => matchGamePlanSamePlayer(lineup[posId], assignment[posId]));
    if (unchanged) return null;

    const currentAssignment = Object.fromEntries(slots.map((posId) => [posId, lineup[posId] || null]));
    const baseline = scoreMatchGamePlanLineStatsAssignment(
        currentAssignment,
        slots,
        match,
        seasonStatByKey,
        zoneId
    );
    const candidate = scoreMatchGamePlanLineStatsAssignment(
        assignment,
        slots,
        match,
        seasonStatByKey,
        zoneId
    );
    if (!isBetterMatchGamePlanLineStatsSuggestion(candidate, baseline)) return null;

    const { swaps } = diffMatchGamePlanZoneAssignment(lineup, slots, assignment, formationId);
    if (!swaps.length) return null;

    const trial = buildMatchGamePlanLineupWithZoneAssignment(lineup, slots, assignment);
    // Samspill på chip/bar er konsekvens, ikke optimaliseringsmål for A/M/F.
    return {
        zoneId,
        slots: [...slots],
        formationId,
        currentScore: scoreMatchGamePlanLineupZoneSamspill(lineup, slots, opts),
        currentFilled: baseline.filled,
        score: scoreMatchGamePlanLineupZoneSamspill(trial, slots, opts),
        filled: candidate.filled,
        assignment,
        swaps,
        summary: summarizeMatchGamePlanSuggestSwaps(swaps, formationId)
    };
}

function isMatchGamePlanAttackStrikerSlot(posId) {
    return posId === 'SP' || posId === 'SP2';
}

function getMatchGamePlanAttackFillOrder(slots) {
    // SP/SV først (samme stats-posisjon), deretter SH, VK, HK.
    const preferred = ['SP', 'SP2', 'VK', 'HK'];
    const present = new Set(slots || []);
    const ordered = preferred.filter((posId) => present.has(posId));
    (slots || []).forEach((posId) => {
        if (!ordered.includes(posId)) ordered.push(posId);
    });
    return ordered;
}

function playerFitsMatchGamePlanAttackSuggestSlot(player, posId, match) {
    if (!player || !posId) return false;
    if (isMatchGamePlanAttackStrikerSlot(posId)) {
        // Kun ekte spiss-profil eller kamper på SP/SV/SH (SP2 → SP i stats).
        if (playerHasSamspillPreferredFit(player, 'SP', match) || playerHasSamspillPreferredFit(player, 'SP2', match)) {
            return true;
        }
        return (Number(getMatchGamePlanLineStatsPosStat(player, 'SP')?.matches) || 0) > 0;
    }
    if (playerHasSamspillPreferredFit(player, posId, match)) return true;
    return (Number(getMatchGamePlanLineStatsPosStat(player, posId)?.matches) || 0) > 0;
}

function collectMatchGamePlanAttackSuggestCandidates(match, lineup, slots) {
    const seen = new Set();
    const candidates = [];
    const pushPlayer = (player, { allowOutsideLine = false } = {}) => {
        if (!player || !isMatchGamePlanPlayerAvailableForSamspill(player, match)) return;
        const key = player.id || player.navn;
        if (!key || seen.has(key)) return;
        // Ikke trekk spillere som allerede er satt utenfor A (f.eks. DM → SP).
        if (!allowOutsideLine && isMatchGamePlanPlayerLockedOutsideSuggestSlots(lineup, slots, player)) {
            return;
        }
        if (!(slots || []).some((posId) => playerFitsMatchGamePlanAttackSuggestSlot(player, posId, match))) {
            return;
        }
        seen.add(key);
        candidates.push(player);
    };

    (slots || []).forEach((posId) => pushPlayer(lineup?.[posId], { allowOutsideLine: true }));
    getMatchDetailAttendingPlayers(match).forEach((player) => pushPlayer(player));
    return candidates;
}

// Full kredit for posisjonsminutter rundt 8 × 75' (skiller starter fra korte innbytter).
const MATCH_GAME_PLAN_ATTACK_MINUTES_FULL = 600;
// Liten invertert-fot-bonus på kant (VK høyrebent / HK venstrebent) — ikke overstyr pos-kvalitet.
const MATCH_GAME_PLAN_ATTACK_FOOT_BONUS = 3;

function getMatchGamePlanAttackPreferredFoot(posId) {
    if (posId === 'VK') return 'Høyre';
    if (posId === 'HK') return 'Venstre';
    return null;
}

function getMatchGamePlanAttackFootMatch(player, posId) {
    const preferred = getMatchGamePlanAttackPreferredFoot(posId);
    if (!preferred || !player) return false;
    const foot = String(player.fot || '').trim();
    return foot === preferred || foot === 'Begge';
}

function getMatchGamePlanAttackSlotPlayerScore(player, posId, match, seasonStat = null) {
    if (!player || !posId) {
        return {
            score: 0,
            matches: 0,
            minutes: 0,
            xp: 0,
            snittBidrag: 0,
            posForm: 0,
            snittBors: 0,
            form: 0,
            matchesScore: 0,
            minutesScore: 0,
            xpScore: 0,
            borsScore: 0,
            footBonus: 0,
            footMatch: false,
            hasPosMatches: false,
            sampleOk: false
        };
    }

    // SP/SV/SH deler SP-stats (SP2 normaliseres til SP).
    const statsPosId = isMatchGamePlanAttackStrikerSlot(posId) ? 'SP' : posId;
    const isStriker = isMatchGamePlanAttackStrikerSlot(posId);
    const posStat = getMatchGamePlanLineStatsPosStat(player, statsPosId);
    const seasonStatResolved = seasonStat || getMatchGamePlanPlayerSeasonStat(player, match);
    const matches = Number(posStat?.matches) || 0;
    const minutes = Math.max(0, Math.floor(Number(posStat?.minutes) || 0));
    const snittBidrag = matches > 0 ? getMatchGamePlanSnittBidrag(posStat) : 0;
    const bestKampbonus = Number(seasonStatResolved?.bestKampbonus) || 0;
    const snittBidragScore = snittBidrag > 0
        ? (bestKampbonus > 0
            ? Math.max(0, Math.min(100, (snittBidrag / bestKampbonus) * 100))
            : Math.max(0, Math.min(100, ((snittBidrag - 5) / 35) * 100)))
        : 0;
    const xp = matches > 0 ? getMatchGamePlanXpValue(posStat) : 0;
    const snittBors = (Number(posStat?.ratingsCount) || 0) > 0
        ? (Number(posStat.ratingsSum) || 0) / Number(posStat.ratingsCount)
        : 0;
    const posForm = posStat?.entries?.length
        ? Number(computeMatchGamePlanPositionForm(posStat.entries)) || 0
        : 0;
    const form = Number(getMatchGamePlanPlayerForm(player, match)) || 0;

    const matchesScore = Math.max(0, Math.min(100, (matches / 8) * 100));
    const minutesScore = Math.max(0, Math.min(100, (minutes / MATCH_GAME_PLAN_ATTACK_MINUTES_FULL) * 100));
    const xpScore = Math.max(0, Math.min(100, xp * 40));
    const borsScore = snittBors > 0 ? Math.max(0, Math.min(100, snittBors * 10)) : 0;
    // Myk √-sample: 1 kamp ≈ 0.58, 2 ≈ 0.82, 3+ = 1 — kvalitet veier, volum demper støy.
    const sample = matches > 0 ? Math.min(1, Math.sqrt(matches / MATCH_GAME_PLAN_LINE_STATS_SAMPLE_FULL)) : 0;

    // Kvalitet først (bidrag/pos-form). XP tyngre på spiss; kant uten mål skal ikke tape på 0 XP.
    // Treffer: Kristian K > Adrian på HK (samme kampantall, bedre pos-stats).
    const quality = isStriker
        ? (
            snittBidragScore * 0.30
            + posForm * 0.25
            + xpScore * 0.20
            + borsScore * 0.15
            + minutesScore * 0.10
        )
        : (
            snittBidragScore * 0.35
            + posForm * 0.30
            + borsScore * 0.15
            + minutesScore * 0.12
            + matchesScore * 0.08
        );
    const footMatch = getMatchGamePlanAttackFootMatch(player, posId);
    const footBonus = footMatch ? MATCH_GAME_PLAN_ATTACK_FOOT_BONUS : 0;
    const score = Math.round((sample * quality * 0.78 + form * 0.14 + footBonus) * 10) / 10;

    return {
        score,
        matches,
        minutes,
        xp: Math.round(xp * 100) / 100,
        snittBidrag: Math.round(snittBidrag * 10) / 10,
        posForm: Math.round(posForm * 10) / 10,
        snittBors: Math.round(snittBors * 10) / 10,
        form: Math.max(0, Math.min(100, form)),
        matchesScore: Math.round(matchesScore * 10) / 10,
        minutesScore: Math.round(minutesScore * 10) / 10,
        xpScore: Math.round(xpScore * 10) / 10,
        borsScore: Math.round(borsScore * 10) / 10,
        footBonus,
        footMatch,
        hasPosMatches: matches > 0,
        // Soft √-sample i score — ingen hard 3-kamp-tier (ellers taper Kristian K mot lav-bidrag volum).
        sampleOk: matches > 0
    };
}

function compareMatchGamePlanAttackSlotCandidates(left, right) {
    // Først de som faktisk har kamper på posisjonen (SP/SV/SH eller kant).
    if (Boolean(left?.meta?.hasPosMatches) !== Boolean(right?.meta?.hasPosMatches)) {
        return left?.meta?.hasPosMatches ? -1 : 1;
    }
    const scoreDelta = (Number(right?.meta?.score) || 0) - (Number(left?.meta?.score) || 0);
    if (scoreDelta) return scoreDelta;
    const bidragDelta = (Number(right?.meta?.snittBidrag) || 0) - (Number(left?.meta?.snittBidrag) || 0);
    if (bidragDelta) return bidragDelta;
    const posFormDelta = (Number(right?.meta?.posForm) || 0) - (Number(left?.meta?.posForm) || 0);
    if (posFormDelta) return posFormDelta;
    if (Boolean(left?.meta?.footMatch) !== Boolean(right?.meta?.footMatch)) {
        return left?.meta?.footMatch ? -1 : 1;
    }
    const minutesDelta = (Number(right?.meta?.minutes) || 0) - (Number(left?.meta?.minutes) || 0);
    if (minutesDelta) return minutesDelta;
    const matchDelta = (Number(right?.meta?.matches) || 0) - (Number(left?.meta?.matches) || 0);
    if (matchDelta) return matchDelta;
    const xpDelta = (Number(right?.meta?.xp) || 0) - (Number(left?.meta?.xp) || 0);
    if (xpDelta) return xpDelta;
    return String(left?.player?.navn || '').localeCompare(
        String(right?.player?.navn || ''),
        'nb',
        { sensitivity: 'base' }
    );
}

function scoreMatchGamePlanAttackAssignment(assignment, slots, match) {
    let filled = 0;
    let withPosMatches = 0;
    let scoreSum = 0;

    (slots || []).forEach((posId) => {
        const player = assignment?.[posId];
        if (!player) return;
        filled += 1;
        const meta = getMatchGamePlanAttackSlotPlayerScore(player, posId, match);
        if (meta.hasPosMatches) withPosMatches += 1;
        scoreSum += Number(meta.score) || 0;
    });

    return { filled, withPosMatches, scoreSum };
}

function isBetterMatchGamePlanAttackSuggestion(candidate, baseline) {
    if (!candidate) return false;
    if (!baseline) return true;
    if (candidate.filled !== baseline.filled) return candidate.filled > baseline.filled;
    if (candidate.withPosMatches !== baseline.withPosMatches) {
        return candidate.withPosMatches > baseline.withPosMatches;
    }
    return candidate.scoreSum > baseline.scoreSum;
}

function computeMatchGamePlanBestAttackSuggestion(match) {
    const slots = getMatchGamePlanSuggestSlots(match, 'angrep');
    if (!slots.length) return null;

    const lineup = cloneMatchGamePlanLineup(getMatchGamePlanDraftLineup(match));
    const formationId = getMatchGamePlanDraftFormation(match);
    const opts = {
        ...getMatchGamePlanSamspillFilter(match),
        formationId
    };
    const candidates = collectMatchGamePlanAttackSuggestCandidates(match, lineup, slots);
    if (!candidates.length) return null;

    const fillOrder = getMatchGamePlanAttackFillOrder(slots);
    const assignment = Object.fromEntries(slots.map((posId) => [posId, null]));
    let remaining = [...candidates];

    fillOrder.forEach((posId) => {
        const ranked = remaining
            .filter((player) => playerFitsMatchGamePlanAttackSuggestSlot(player, posId, match))
            .map((player) => ({
                player,
                meta: getMatchGamePlanAttackSlotPlayerScore(player, posId, match)
            }))
            .sort(compareMatchGamePlanAttackSlotCandidates);
        const best = ranked[0];
        if (!best?.player) return;
        assignment[posId] = best.player;
        remaining = remaining.filter((player) => !matchGamePlanSamePlayer(player, best.player));
    });

    const unchanged = slots.every((posId) => matchGamePlanSamePlayer(lineup[posId], assignment[posId]));
    if (unchanged) return null;

    const currentAssignment = Object.fromEntries(slots.map((posId) => [posId, lineup[posId] || null]));
    const baseline = scoreMatchGamePlanAttackAssignment(currentAssignment, slots, match);
    const candidate = scoreMatchGamePlanAttackAssignment(assignment, slots, match);
    if (!isBetterMatchGamePlanAttackSuggestion(candidate, baseline)) return null;

    const { swaps } = diffMatchGamePlanZoneAssignment(lineup, slots, assignment, formationId);
    if (!swaps.length) return null;

    const trial = buildMatchGamePlanLineupWithZoneAssignment(lineup, slots, assignment);
    return {
        zoneId: 'angrep',
        slots: [...slots],
        formationId,
        currentScore: scoreMatchGamePlanLineupZoneSamspill(lineup, slots, opts),
        currentFilled: baseline.filled,
        score: scoreMatchGamePlanLineupZoneSamspill(trial, slots, opts),
        filled: candidate.filled,
        assignment,
        swaps,
        summary: summarizeMatchGamePlanSuggestSwaps(swaps, formationId)
    };
}

function computeMatchGamePlanBestMidfieldSuggestion(match) {
    return computeMatchGamePlanBestLineStatsSuggestion(match, 'midtbane');
}

function computeMatchGamePlanBestLineSuggestion(match, zoneId) {
    if (zoneId === 'lag') return computeMatchGamePlanBestXiSuggestion(match);
    if (zoneId === 'angrep') return computeMatchGamePlanBestAttackSuggestion(match);
    if (isMatchGamePlanLineStatsSuggestZone(zoneId)) {
        return computeMatchGamePlanBestLineStatsSuggestion(match, zoneId);
    }
    if (!isMatchGamePlanLineSuggestZone(zoneId)) return null;

    const slots = getMatchGamePlanSuggestSlots(match, zoneId);
    if (!slots.length) return null;

    const lineup = cloneMatchGamePlanLineup(getMatchGamePlanDraftLineup(match));
    const formationId = getMatchGamePlanDraftFormation(match);
    const opts = {
        ...getMatchGamePlanSamspillFilter(match),
        formationId
    };
    const candidates = collectMatchGamePlanLineSuggestCandidates(match, zoneId, lineup, slots);
    if (!candidates.length) return null;

    const currentAssignment = Object.fromEntries(slots.map((posId) => [posId, lineup[posId] || null]));
    const greedyAssignment = buildGreedyMatchGamePlanXiAssignment(match, slots, candidates, opts);
    const improvedCurrent = improveMatchGamePlanXiAssignment(
        match,
        slots,
        candidates,
        currentAssignment,
        opts
    );
    const improvedGreedy = improveMatchGamePlanXiAssignment(
        match,
        slots,
        candidates,
        greedyAssignment,
        opts
    );

    const rank = (assignment) => {
        const trial = buildMatchGamePlanLineupWithZoneAssignment(lineup, slots, assignment);
        return {
            filled: countMatchGamePlanLineupFilledSlots(trial, slots),
            score: scoreMatchGamePlanLineupZoneSamspill(trial, slots, opts),
            assignment
        };
    };
    const bestSeed = [rank(improvedCurrent), rank(improvedGreedy)].reduce((best, item) => (
        isBetterMatchGamePlanLineSuggestion(item, best) ? item : best
    ));

    return finalizeMatchGamePlanSuggestResult(match, zoneId, slots, lineup, bestSeed.assignment, opts);
}

function clearMatchGamePlanLineSuggestPreview() {
    document.querySelectorAll('.match-game-plan-lineup-card.is-suggest-target, .match-bench-player.is-suggest-source').forEach((el) => {
        el.classList.remove('is-suggest-target', 'is-suggest-fill', 'is-suggest-swap', 'is-suggest-source');
        el.querySelectorAll('.match-game-plan-line-suggest-overlay').forEach((node) => node.remove());
        const nameEl = el.querySelector('.match-game-plan-lineup-visual > strong[data-suggest-name-original]');
        if (nameEl) {
            nameEl.textContent = nameEl.dataset.suggestNameOriginal || '';
            delete nameEl.dataset.suggestNameOriginal;
        }
    });
    const builder = document.querySelector('.match-detail-lineup-builder');
    if (builder) builder.classList.remove('is-line-suggest');
    document.querySelector('[data-line-suggest-bar]')?.remove();
    document.querySelector('[data-line-suggest-pitch-actions]')?.remove();
}

function buildMatchGamePlanLineSuggestPlayerChipHtml(swap, formationId) {
    const posLabel = getMatchGamePlanPositionBadgeLabel(swap.posId, formationId);
    const detail = describeMatchGamePlanLineSuggestSwap(swap, formationId);
    return `
        <span class="match-game-plan-line-suggest-player" title="${escapeMatchHtml(detail)}">
            ${buildMatchGamePlanPlayerOptionAvatarHtml(swap.player)}
            <span class="match-game-plan-line-suggest-player-pos">${escapeMatchHtml(posLabel)}</span>
        </span>
    `;
}

function buildMatchGamePlanLineSuggestOverlayHtml(swap, formationId) {
    const photoUrl = getMatchGamePlanPlayerPhotoUrl(swap.player);
    const initials = getMatchGamePlanPlayerInitials(swap.player);
    const posLabel = getMatchGamePlanPositionBadgeLabel(swap.posId, formationId);
    const detail = describeMatchGamePlanLineSuggestSwap(swap, formationId);
    const badgeHtml = buildMatchGamePlanPosBadgeHtml(posLabel, swap.player);
    const media = photoUrl
        ? `<img src="${escapeMatchHtml(photoUrl)}" alt="" loading="lazy" decoding="async">`
        : `<span class="match-game-plan-line-suggest-overlay-fallback" aria-hidden="true">${escapeMatchHtml(initials)}</span>`;
    return `
        <span class="match-game-plan-line-suggest-overlay is-photo" title="${escapeMatchHtml(detail)}">
            ${media}
            ${badgeHtml}
        </span>
    `;
}

function buildMatchGamePlanLineSuggestPitchActionsHtml() {
    return `
        <div class="match-game-plan-line-suggest-pitch-actions" data-line-suggest-pitch-actions>
            <button
                type="button"
                class="match-game-plan-line-suggest-pitch-btn is-apply"
                data-line-suggest-apply
                title="Bruk forslag"
                aria-label="Bruk forslag"
            >
                <i class="fa-solid fa-check" aria-hidden="true"></i>
                <span>Bruk</span>
            </button>
            <button
                type="button"
                class="match-game-plan-line-suggest-pitch-btn is-cancel"
                data-line-suggest-cancel
                title="Avbryt forslag"
                aria-label="Avbryt forslag"
            >
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                <span>Avbryt</span>
            </button>
        </div>
    `;
}

function buildMatchGamePlanLineSuggestBarHtml(suggestion) {
    const scoreLabel = suggestion.currentScore == null && suggestion.score == null
        ? ''
        : ` (${suggestion.currentScore == null ? '–' : suggestion.currentScore} → ${suggestion.score == null ? '–' : suggestion.score})`;
    const title = getMatchGamePlanLineSuggestBarTitle(suggestion.zoneId);
    const formationId = suggestion.formationId || '';
    const playersHtml = (suggestion.swaps || [])
        .map((swap) => buildMatchGamePlanLineSuggestPlayerChipHtml(swap, formationId))
        .join('');
    return `
        <div class="match-game-plan-line-suggest-bar" data-line-suggest-bar>
            <div class="match-game-plan-line-suggest-main">
                <p class="match-game-plan-line-suggest-copy">
                    <strong>${escapeMatchHtml(title)}</strong>${escapeMatchHtml(scoreLabel)}
                </p>
                <div class="match-game-plan-line-suggest-players" aria-label="${escapeMatchHtml(suggestion.summary || 'Foreslåtte spillere')}">
                    ${playersHtml}
                </div>
            </div>
        </div>
    `;
}

function bindMatchGamePlanLineSuggestActionButtons(root, matchId) {
    if (!root) return;
    root.querySelector('[data-line-suggest-apply]')?.addEventListener('click', () => {
        window.applyMatchGamePlanLineSuggest(matchId);
    });
    root.querySelector('[data-line-suggest-cancel]')?.addEventListener('click', () => {
        window.cancelMatchGamePlanLineSuggest(matchId);
    });
}

function applyMatchGamePlanLineSuggestPreview(match, suggestion) {
    clearMatchGamePlanLineSuggestPreview();
    if (!match || !suggestion?.swaps?.length) return;

    const builder = document.querySelector('.match-detail-lineup-builder');
    if (builder) builder.classList.add('is-line-suggest');
    const formationId = suggestion.formationId || getMatchGamePlanDraftFormation(match);

    suggestion.swaps.forEach((swap) => {
        const card = document.querySelector(
            `.match-detail-lineup-pitch-wrap .match-game-plan-lineup-card[data-game-plan-node="${swap.posId}"]`
        );
        if (card) {
            const isMove = Boolean(swap.fromPosId && swap.fromPosId !== swap.posId);
            const isFill = !swap.outgoing && !isMove;
            card.classList.add(
                'is-suggest-target',
                isFill ? 'is-suggest-fill' : 'is-suggest-swap'
            );
            const photoHost = card.querySelector(
                '.match-game-plan-lineup-photo-area, .match-game-plan-lineup-empty-slot'
            );
            const host = photoHost || card.querySelector('.match-game-plan-lineup-visual');
            if (host && !host.querySelector('.match-game-plan-line-suggest-overlay')) {
                const wrap = document.createElement('div');
                wrap.innerHTML = buildMatchGamePlanLineSuggestOverlayHtml(swap, formationId).trim();
                const overlay = wrap.firstElementChild;
                if (overlay) host.appendChild(overlay);
            }
            const nameEl = card.querySelector('.match-game-plan-lineup-visual > strong');
            if (nameEl && nameEl.dataset.suggestNameOriginal == null) {
                nameEl.dataset.suggestNameOriginal = nameEl.textContent || '';
                nameEl.textContent = swap.playerName || '';
            }
        }

        if (swap.fromPosId && swap.fromPosId !== swap.posId) {
            const fromCard = document.querySelector(
                `.match-detail-lineup-pitch-wrap .match-game-plan-lineup-card[data-game-plan-node="${swap.fromPosId}"]`
            );
            if (fromCard) fromCard.classList.add('is-suggest-target', 'is-suggest-swap');
        }

        const playerId = swap.player?.id;
        if (playerId) {
            const benchEl = document.querySelector(
                `.match-detail-squad-list .match-bench-player[data-player-id="${playerId}"]`
            );
            if (benchEl) benchEl.classList.add('is-suggest-source');
        }
    });

    const zonesHost = document.querySelector(
        '.match-detail-lineup-pitch-wrap [data-pitch-samspill-zones]'
    );
    if (zonesHost) {
        const actionsWrap = document.createElement('div');
        actionsWrap.innerHTML = buildMatchGamePlanLineSuggestPitchActionsHtml().trim();
        const actions = actionsWrap.firstElementChild;
        if (actions) {
            zonesHost.appendChild(actions);
            bindMatchGamePlanLineSuggestActionButtons(actions, match.id);
        }
    }

    const footer = document.querySelector('.match-detail-lineup-builder .match-game-plan-lineup-footer');
    if (footer) {
        const wrap = document.createElement('div');
        wrap.innerHTML = buildMatchGamePlanLineSuggestBarHtml(suggestion).trim();
        const bar = wrap.firstElementChild;
        if (bar) footer.prepend(bar);
    }
}

function syncMatchGamePlanLineSuggestUi(match) {
    const suggestion = getMatchGamePlanLineSuggest(match);
    if (!suggestion) {
        clearMatchGamePlanLineSuggestPreview();
        return;
    }
    applyMatchGamePlanLineSuggestPreview(match, suggestion);
}

window.toggleMatchGamePlanLineSuggest = function(matchId, zoneId) {
    const match = (window.activeMatches || []).find((item) => item.id === matchId);
    if (!match || !isMatchGamePlanLineSuggestZone(zoneId)) return;

    const current = getMatchGamePlanLineSuggest(match);
    if (current?.zoneId === zoneId) {
        clearMatchGamePlanLineSuggest(match);
        syncMatchGamePlanPitchSamspillZoneTotals(match);
        return;
    }

    const suggestion = computeMatchGamePlanBestLineSuggestion(match, zoneId);
    if (!suggestion) {
        clearMatchGamePlanLineSuggest(match);
        syncMatchGamePlanPitchSamspillZoneTotals(match);
        showMatchGamePlanLineSuggestEmptyFeedback(match, zoneId);
        return;
    }

    setMatchGamePlanLineSuggest(match, suggestion);
    syncMatchGamePlanPitchSamspillZoneTotals(match);
};

window.cancelMatchGamePlanLineSuggest = function(matchId) {
    const match = (window.activeMatches || []).find((item) => item.id === matchId);
    if (!match) return;
    clearMatchGamePlanLineSuggest(match);
    syncMatchGamePlanPitchSamspillZoneTotals(match);
};

window.applyMatchGamePlanLineSuggest = function(matchId) {
    const match = (window.activeMatches || []).find((item) => item.id === matchId);
    const suggestion = getMatchGamePlanLineSuggest(match);
    if (!match || !suggestion?.assignment) return;

    const slots = suggestion.slots?.length
        ? suggestion.slots
        : getMatchGamePlanSuggestSlots(match, suggestion.zoneId);
    const previousLineup = getMatchGamePlanDraftLineup(match);
    const draft = getMatchGamePlanDraft(match);
    const nextLineup = buildMatchGamePlanLineupWithZoneAssignment(
        previousLineup,
        slots,
        suggestion.assignment
    );
    const affected = new Set(slots);
    suggestion.swaps.forEach((swap) => {
        affected.add(swap.posId);
        if (swap.fromPosId) affected.add(swap.fromPosId);
        getMatchGamePlanDraftLineupPosIdsForPlayer(previousLineup, swap.player).forEach((posId) => affected.add(posId));
        getMatchGamePlanDraftLineupPosIdsForPlayer(previousLineup, swap.outgoing).forEach((posId) => affected.add(posId));
        getMatchGamePlanDraftLineupPosIdsForPlayer(nextLineup, swap.player).forEach((posId) => affected.add(posId));
    });

    draft.lineup = nextLineup;
    markMatchGamePlanDraftTouched(match);
    clearMatchGamePlanLineSuggest(match);
    refreshMatchGamePlanLineupAfterChange(match, [...affected]);
    syncMatchGamePlanLineupSaveState(match);
};

function getMatchSummaryPlayerMatchRating(match, player) {
    if (!match || !player || typeof window.getPlayerRefMapValue !== 'function') return null;
    const rating = Number(window.getPlayerRefMapValue(match.ratings, player, 0)) || 0;
    return rating > 0 ? rating : null;
}

function getMatchSummaryRatedPlayers(match) {
    if (!match) return [];

    const players = [];
    const seen = new Set();
    const pushPlayer = (player) => {
        if (!player) return;
        const rating = getMatchSummaryPlayerMatchRating(match, player);
        if (rating == null) return;
        const key = player.id || player.navn || '';
        if (!key || seen.has(key)) return;
        seen.add(key);
        players.push(player);
    };

    const attending = typeof getMatchDetailAttendingPlayers === 'function'
        ? getMatchDetailAttendingPlayers(match)
        : [];
    attending.forEach((player) => pushPlayer(player));

    if (!players.length && match.ratings && typeof match.ratings === 'object') {
        Object.keys(match.ratings).forEach((ref) => {
            const player = typeof window.findPlayerByRef === 'function'
                ? window.findPlayerByRef(ref)
                : null;
            pushPlayer(player);
        });
    }

    return players;
}

function getMatchSummaryAllRatedSnittBors(match) {
    const players = getMatchSummaryRatedPlayers(match);
    if (!players.length) return null;
    const ratings = players
        .map((player) => getMatchSummaryPlayerMatchRating(match, player))
        .filter((rating) => rating != null);
    if (!ratings.length) return null;
    return Math.round((ratings.reduce((sum, value) => sum + value, 0) / ratings.length) * 10) / 10;
}

function getMatchSummaryKamptroppPlayers(match) {
    if (!match || typeof getMatchDetailAttendingPlayers !== 'function') return [];
    return getMatchDetailAttendingPlayers(match).filter(Boolean);
}

function getMatchSummaryKamptroppSeasonSnittBors(match) {
    const players = getMatchSummaryKamptroppPlayers(match);
    if (!players.length) return null;
    const statsByName = typeof getMatchGamePlanPitchXiStatsByName === 'function'
        ? getMatchGamePlanPitchXiStatsByName(match)
        : new Map();
    const seasonValues = players
        .map((player) => Number(statsByName.get(player.navn)?.snittBors) || 0)
        .filter((value) => value > 0);
    if (!seasonValues.length) return null;
    return Math.round((seasonValues.reduce((sum, value) => sum + value, 0) / seasonValues.length) * 10) / 10;
}

function getMatchSummaryKamptroppSeasonKampbidrag(match) {
    const players = getMatchSummaryKamptroppPlayers(match);
    if (!players.length) return null;
    const seasonValues = players
        .map((player) => Number(getMatchGamePlanPlayerKampbidrag(player, match)) || 0)
        .filter((value) => value > 0);
    if (!seasonValues.length) return null;
    return Math.round(seasonValues.reduce((sum, value) => sum + value, 0) / seasonValues.length);
}

function getMatchSummaryKamptroppFormSnitt(match) {
    const players = getMatchSummaryKamptroppPlayers(match);
    if (!players.length) return null;
    const values = players
        .map((player) => Number(getMatchGamePlanPlayerForm(player, match)) || 0)
        .filter((value) => value > 0);
    if (!values.length) return null;
    return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function getMatchSummaryKamptroppSesongSnitt(match) {
    const players = getMatchSummaryKamptroppPlayers(match);
    if (!players.length) return null;
    const statsByName = typeof getMatchGamePlanPitchXiStatsByName === 'function'
        ? getMatchGamePlanPitchXiStatsByName(match)
        : new Map();
    const values = players
        .map((player) => Number(statsByName.get(player.navn)?.totalScore) || 0)
        .filter((value) => value > 0);
    if (!values.length) return null;
    return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function getMatchSummaryMatchParticipantPlayers(match) {
    let players = getMatchSummaryRatedPlayers(match);
    if (!players.length) players = getMatchSummaryKampbidragPlayers(match);
    return players;
}

function getMatchSummaryMatchSesongSnitt(match) {
    const players = getMatchSummaryMatchParticipantPlayers(match);
    if (!players.length) return null;
    const statsByName = typeof getMatchGamePlanPitchXiStatsByName === 'function'
        ? getMatchGamePlanPitchXiStatsByName(match)
        : new Map();
    const values = players
        .map((player) => Number(statsByName.get(player.navn)?.totalScore) || 0)
        .filter((value) => value > 0);
    if (!values.length) return null;
    return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function getMatchSummaryMatchFormSnitt(match) {
    const players = getMatchSummaryMatchParticipantPlayers(match);
    if (!players.length) return null;
    const values = players
        .map((player) => Number(getMatchGamePlanPlayerForm(player, match)) || 0)
        .filter((value) => value > 0);
    if (!values.length) return null;
    return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function getMatchSummaryKamptroppPlayersForZone(match, zoneId) {
    const tropp = getMatchSummaryKamptroppPlayers(match);
    if (!zoneId || zoneId === 'lag') return tropp;
    const slots = typeof getMatchGamePlanSamspillZonePositions === 'function'
        ? (getMatchGamePlanSamspillZonePositions(match)[zoneId] || [])
        : [];
    if (!slots.length) return tropp;
    return tropp.filter((player) => (
        slots.some((posId) => playerFitsSamspillSlot(player, posId, match))
    ));
}

function getMatchSummaryKamptroppZoneSeasonSnittBors(match, zoneId) {
    const players = getMatchSummaryKamptroppPlayersForZone(match, zoneId);
    if (!players.length) return null;
    const statsByName = typeof getMatchGamePlanPitchXiStatsByName === 'function'
        ? getMatchGamePlanPitchXiStatsByName(match)
        : new Map();
    const values = players
        .map((player) => Number(statsByName.get(player.navn)?.snittBors) || 0)
        .filter((value) => value > 0);
    if (!values.length) return null;
    return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}

function getMatchSummaryVsSeasonTone(matchValue, seasonValue, nearThreshold = 0.3, options = {}) {
    const allowZero = options.allowZero === true;
    if (!(Number(seasonValue) > 0)) return 'muted';
    if (matchValue == null || !Number.isFinite(Number(matchValue))) return 'muted';
    if (!allowZero && !(Number(matchValue) > 0)) return 'muted';
    const delta = Number(matchValue) - Number(seasonValue);
    if (delta > 0) return 'green';
    if (delta <= -Math.abs(Number(nearThreshold) || 0.3)) return 'red';
    return 'amber';
}

function getMatchSummaryMatchXpTotal(match) {
    if (!match) return null;
    let total = 0;
    let hasData = false;
    [match.scorers, match.assists].forEach((map) => {
        if (!map || typeof map !== 'object') return;
        Object.values(map).forEach((value) => {
            const amount = Math.max(0, Number(value) || 0);
            if (amount > 0) hasData = true;
            total += amount;
        });
    });
    // Show 0 when scorers/assists maps exist but are empty / zeroed.
    if (!hasData && !(match.scorers || match.assists)) return null;
    return total;
}

function getMatchSummarySeasonExpectedXp(match) {
    const players = getMatchSummaryKamptroppPlayers(match);
    if (!players.length) return null;

    const statsByName = typeof getMatchGamePlanPitchXiStatsByName === 'function'
        ? getMatchGamePlanPitchXiStatsByName(match)
        : new Map();
    const rates = players
        .map((player) => {
            const row = statsByName.get(player?.navn) || null;
            const expected = Number(row?.expectedMalpoeng);
            if (Number.isFinite(expected) && expected > 0) return expected;
            const kamper = Number(row?.kamper) || 0;
            if (kamper <= 0) return null;
            const mal = Number(row?.mal) || 0;
            const assist = Number(row?.assist) || 0;
            const rate = (mal + assist) / kamper;
            return rate > 0 ? rate : null;
        })
        .filter((value) => value != null);

    if (!rates.length) return null;
    return Math.round(rates.reduce((sum, value) => sum + value, 0) * 10) / 10;
}

function getMatchSummarySnittBorsTone(matchSnitt, seasonSnitt, nearThreshold = 0.3) {
    return getMatchSummaryVsSeasonTone(matchSnitt, seasonSnitt, nearThreshold);
}

function getMatchSummaryPlayerMatchPoints(match, player) {
    if (!match || !player || typeof window.calculatePlayerMatchPoints !== 'function') return null;
    const details = window.calculatePlayerMatchPoints(match, player, true);
    const total = Number(details?.total);
    if (!Number.isFinite(total)) return null;
    // Include anyone who earned points this match (pitch or benk-oppmøte).
    if (total <= 0 && details?.onPitch === false) return null;
    if (total < 0) return null;
    return total;
}

function getMatchSummaryKampbidragPlayers(match) {
    if (!match) return [];
    const players = [];
    const seen = new Set();
    const attending = typeof getMatchDetailAttendingPlayers === 'function'
        ? getMatchDetailAttendingPlayers(match)
        : [];
    attending.forEach((player) => {
        if (!player) return;
        const points = getMatchSummaryPlayerMatchPoints(match, player);
        if (points == null) return;
        const key = player.id || player.navn || '';
        if (!key || seen.has(key)) return;
        seen.add(key);
        players.push(player);
    });
    return players;
}

function getMatchSummaryAllKampbidragSnitt(match) {
    const players = getMatchSummaryKampbidragPlayers(match);
    if (!players.length) return null;
    const points = players
        .map((player) => getMatchSummaryPlayerMatchPoints(match, player))
        .filter((value) => value != null);
    if (!points.length) return null;
    return Math.round(points.reduce((sum, value) => sum + value, 0) / points.length);
}

function getMatchSummaryXiMatchMetrics(match, players, lineup = null) {
    const list = Array.isArray(players) ? players : [];
    const empty = {
        snittBors: null,
        poeng: null,
        xp: null,
        minutes: null,
        zoneRatings: { lag: null, angrep: null, midtbane: null, forsvar: null }
    };
    if (!match || !list.length) return empty;

    const ratings = [];
    const points = [];
    const minutes = [];
    let xp = 0;
    const zoneRatings = {
        lag: [],
        angrep: [],
        midtbane: [],
        forsvar: []
    };
    const zones = typeof getMatchGamePlanSamspillZonePositions === 'function'
        ? getMatchGamePlanSamspillZonePositions(match)
        : {};

    const avg = (values) => {
        if (!values.length) return null;
        return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
    };

    list.forEach((player) => {
        const rating = getMatchSummaryPlayerMatchRating(match, player);
        if (rating != null) {
            ratings.push(rating);
            zoneRatings.lag.push(rating);
        }

        if (typeof window.calculatePlayerMatchPoints === 'function') {
            const details = window.calculatePlayerMatchPoints(match, player, true);
            const total = Number(details?.total);
            if (Number.isFinite(total) && details?.onPitch !== false) points.push(total);
        }

        if (typeof window.getPlayerRefMapValue === 'function') {
            const goals = Number(window.getPlayerRefMapValue(match.scorers, player, 0)) || 0;
            const assists = Number(window.getPlayerRefMapValue(match.assists, player, 0)) || 0;
            xp += goals + assists;

            if (typeof window.matchHasMinutesTracking === 'function'
                && window.matchHasMinutesTracking(match)) {
                const minutesRaw = window.getPlayerRefMapValue(match.minutesPlayed, player, null);
                if (minutesRaw !== null && minutesRaw !== undefined && minutesRaw !== '') {
                    minutes.push(Math.max(0, Math.floor(Number(minutesRaw) || 0)));
                }
            }
        }
    });

    Object.entries(lineup || {}).forEach(([posId, player]) => {
        if (!player || !posId) return;
        const rating = getMatchSummaryPlayerMatchRating(match, player);
        if (rating == null) return;
        ['angrep', 'midtbane', 'forsvar'].forEach((zoneId) => {
            if ((zones[zoneId] || []).includes(posId)) zoneRatings[zoneId].push(rating);
        });
    });

    return {
        snittBors: avg(ratings),
        poeng: points.length
            ? Math.round(points.reduce((sum, value) => sum + value, 0) / points.length)
            : null,
        xp: xp > 0 ? xp : (ratings.length || points.length ? 0 : null),
        minutes: minutes.length
            ? Math.round(minutes.reduce((sum, value) => sum + value, 0) / minutes.length)
            : null,
        zoneRatings: {
            lag: avg(zoneRatings.lag),
            angrep: avg(zoneRatings.angrep),
            midtbane: avg(zoneRatings.midtbane),
            forsvar: avg(zoneRatings.forsvar)
        }
    };
}

function getMatchSummaryAfterMatchRatingTone(score) {
    if (score == null || !(Number(score) > 0)) return 'muted';
    if (score >= 7) return 'green';
    if (score >= 5.5) return 'amber';
    return 'red';
}

function getMatchSummaryLineupZoneSeasonSnittBors(match, lineup, zoneId) {
    const slots = typeof getMatchGamePlanSamspillZonePositions === 'function'
        ? (getMatchGamePlanSamspillZonePositions(match)[zoneId] || [])
        : [];
    if (!slots.length) return null;
    const statsByName = typeof getMatchGamePlanPitchXiStatsByName === 'function'
        ? getMatchGamePlanPitchXiStatsByName(match)
        : new Map();
    const values = [];
    Object.entries(lineup || {}).forEach(([posId, player]) => {
        if (!player || !slots.includes(posId)) return;
        const season = Number(statsByName.get(player.navn)?.snittBors) || 0;
        if (season > 0) values.push(season);
    });
    if (!values.length) return null;
    return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}

function buildMatchSummaryPitchChipsHtml(match, context = {}) {
    if (!match) return '';

    const lineup = typeof getMatchGamePlanLineup === 'function'
        ? getMatchGamePlanLineup(match)
        : (typeof getMatchGamePlanDraftLineup === 'function' ? getMatchGamePlanDraftLineup(match) : {});
    const players = getMatchGamePlanPitchXiPlayersFromLineup(lineup);
    const hasLineup = players.length > 0 || matchHasSavedGamePlanLineup(match);

    const seasonTotals = typeof getMatchGamePlanPitchXiTotals === 'function'
        ? getMatchGamePlanPitchXiTotals(match)
        : { playerCount: 0, snittBors: null };
    const contextAvg = Number(context.avgRating);
    const snittBors = getMatchSummaryAllRatedSnittBors(match)
        ?? (Number.isFinite(contextAvg) && contextAvg > 0 ? Math.round(contextAvg * 10) / 10 : null);
    const troppSnittBors = getMatchSummaryKamptroppSeasonSnittBors(match)
        ?? (Number(seasonTotals.snittBors) > 0 ? Number(seasonTotals.snittBors) : null);
    const kampbidrag = getMatchSummaryAllKampbidragSnitt(match);
    const troppKampbidrag = getMatchSummaryKamptroppSeasonKampbidrag(match)
        ?? (Number(seasonTotals.kampbidrag) > 0 ? Number(seasonTotals.kampbidrag) : null);
    const matchSesong = getMatchSummaryMatchSesongSnitt(match);
    const troppSesong = getMatchSummaryKamptroppSesongSnitt(match)
        ?? (Number(seasonTotals.sesong) > 0 ? Number(seasonTotals.sesong) : null);
    const matchForm = getMatchSummaryMatchFormSnitt(match);
    const troppForm = getMatchSummaryKamptroppFormSnitt(match)
        ?? (Number(seasonTotals.form) > 0 ? Number(seasonTotals.form) : null);
    const formationId = getMatchGamePlanFormation(match);
    // Before = same as lineup chips (current match excluded). After = include this match.
    const samspillBefore = getMatchGamePlanPitchSamspillZoneScoresForLineup(
        lineup,
        match,
        formationId,
        { excludeMatchId: match?.id || null }
    );
    const samspillAfter = getMatchGamePlanPitchSamspillZoneScoresForLineup(
        lineup,
        match,
        formationId,
        { excludeMatchId: null }
    );

    const hasAnyMatchStat = [
        matchSesong,
        kampbidrag,
        matchForm,
        snittBors,
        samspillAfter.lag,
        samspillAfter.angrep,
        samspillAfter.midtbane,
        samspillAfter.forsvar
    ].some((value) => value != null);

    if (!hasLineup && !hasAnyMatchStat) return '';

    const formatMetricNumber = (value, decimals = 0) => {
        if (value == null || !Number.isFinite(Number(value))) return null;
        const num = Number(value);
        return decimals > 0 ? num.toFixed(decimals) : String(Math.round(num));
    };

    const formatSignedDelta = (matchValue, compareValue, decimals = 0) => {
        if (matchValue == null || compareValue == null) return '';
        if (!Number.isFinite(Number(matchValue)) || !Number.isFinite(Number(compareValue))) return '';
        const delta = Number(matchValue) - Number(compareValue);
        const factor = 10 ** Math.max(0, decimals);
        const rounded = Math.round(delta * factor) / factor;
        if (Object.is(rounded, -0) || rounded === 0) return '±0';
        const sign = rounded > 0 ? '+' : '';
        return decimals > 0 ? `${sign}${rounded.toFixed(decimals)}` : `${sign}${Math.round(rounded)}`;
    };

    const kampnivaaCards = [
        {
            key: 'sesong',
            label: 'Sesong',
            icon: 'fa-ranking-star',
            value: formatMetricNumber(matchSesong),
            tone: getMatchSummaryVsSeasonTone(matchSesong, troppSesong, 5),
            compare: troppSesong != null && matchSesong != null
                ? `${formatSignedDelta(matchSesong, troppSesong)} · tropp ${formatMetricNumber(troppSesong)}`
                : '',
            title: 'Sesongsnitt for spillere med børs/poeng i kampen'
        },
        {
            key: 'kampbidrag',
            label: 'Kampbidrag',
            icon: 'fa-chart-line',
            value: formatMetricNumber(kampbidrag),
            tone: getMatchSummaryVsSeasonTone(kampbidrag, troppKampbidrag, 2),
            compare: troppKampbidrag != null && kampbidrag != null
                ? `${formatSignedDelta(kampbidrag, troppKampbidrag)} · tropp ${formatMetricNumber(troppKampbidrag)}`
                : '',
            title: 'Snitt kampbidrag for alle med poeng i kampen'
        },
        {
            key: 'form',
            label: 'Form',
            icon: 'fa-heart-pulse',
            value: formatMetricNumber(matchForm),
            tone: getMatchSummaryVsSeasonTone(matchForm, troppForm, 8),
            compare: troppForm != null && matchForm != null
                ? `${formatSignedDelta(matchForm, troppForm)} · tropp ${formatMetricNumber(troppForm)}`
                : '',
            title: 'Formsnitt for spillere med børs/poeng i kampen'
        },
        {
            key: 'snittbors',
            label: 'Snittbørs',
            icon: 'fa-star',
            value: formatMetricNumber(snittBors, 1),
            tone: getMatchSummarySnittBorsTone(snittBors, troppSnittBors),
            compare: troppSnittBors != null && snittBors != null
                ? `${formatSignedDelta(snittBors, troppSnittBors, 1)} · tropp ${formatMetricNumber(troppSnittBors, 1)}`
                : '',
            title: 'Snittbørs for alle som har fått børs i kampen'
        }
    ];

    const samspillCards = [
        { id: 'lag', label: 'Lag', icon: 'fa-link' },
        { id: 'angrep', label: 'Angrep', icon: 'fa-futbol' },
        { id: 'midtbane', label: 'Midtbane', icon: 'fa-diagram-project' },
        { id: 'forsvar', label: 'Forsvar', icon: 'fa-shield-halved' }
    ].map(({ id, label, icon }) => {
        const afterScore = samspillAfter[id];
        const beforeScore = samspillBefore[id];
        const delta = formatSignedDelta(afterScore, beforeScore);
        let compare = '';
        if (afterScore != null && beforeScore != null) {
            compare = delta && delta !== '±0'
                ? `${delta} · fra ${formatMetricNumber(beforeScore)}`
                : `fra ${formatMetricNumber(beforeScore)}`;
        }
        return {
            key: id,
            label,
            icon,
            value: formatMetricNumber(afterScore) ?? '-',
            tone: getMatchSummaryVsSeasonTone(afterScore, beforeScore, 5),
            compare,
            title: `${label}: samspillsnitt for 11eren etter kampen`
        };
    });

    const renderMetricCard = (card) => {
        const toneClass = card.tone && card.tone !== 'muted' ? ` is-${card.tone}` : '';
        const valueText = card.value == null || card.value === '' ? '–' : card.value;
        const iconHtml = card.icon
            ? `<i class="fa-solid ${escapeMatchHtml(card.icon)} stats-kamp-summary-metric-bg-icon" aria-hidden="true"></i>`
            : '';
        return `
            <article
                class="stats-kamp-summary-metric-card${toneClass}"
                title="${escapeMatchHtml(card.title || card.label)}"
            >
                ${iconHtml}
                <span class="stats-kamp-summary-metric-label">${escapeMatchHtml(card.label)}</span>
                <strong class="stats-kamp-summary-metric-value">${escapeMatchHtml(valueText)}</strong>
                ${card.compare
                    ? `<span class="stats-kamp-summary-metric-compare">${escapeMatchHtml(card.compare)}</span>`
                    : '<span class="stats-kamp-summary-metric-compare is-empty">–</span>'}
            </article>
        `;
    };

    const hasKampnivaa = kampnivaaCards.some((card) => card.value != null && card.value !== '-');
    const hasSamspill = samspillCards.some((card) => card.value != null && card.value !== '-');
    if (!hasKampnivaa && !hasSamspill) return '';

    return `
        <div class="stats-kamp-summary-metrics" aria-label="Kampnivå og samspill">
            ${hasKampnivaa ? `
            <section class="stats-kamp-summary-metric-section" aria-label="Kampnivå">
                <h5 class="stats-kamp-summary-metric-heading">Kampnivå</h5>
                <div class="stats-kamp-summary-metric-grid">
                    ${kampnivaaCards.map(renderMetricCard).join('')}
                </div>
            </section>` : ''}
            ${hasSamspill ? `
            <section class="stats-kamp-summary-metric-section" aria-label="Samspill">
                <h5 class="stats-kamp-summary-metric-heading">Samspill</h5>
                <div class="stats-kamp-summary-metric-grid">
                    ${samspillCards.map(renderMetricCard).join('')}
                </div>
            </section>` : ''}
        </div>
    `;
}
window.buildMatchSummaryPitchChipsHtml = buildMatchSummaryPitchChipsHtml;

function buildMatchBenchPlayerHtml(match, player) {
    const displayName = getMatchGamePlanPlayerShortName(player);
    const photoUrl = getMatchGamePlanPlayerPhotoUrl(player);
    const pitchPosId = getMatchGamePlanPlayerPitchPosId(match, player);
    const isOnPitch = Boolean(pitchPosId);
    const pitchCode = isOnPitch
        ? getMatchGamePlanPositionBadgeLabel(pitchPosId, getMatchGamePlanDraftFormation(match))
        : '';
    const injuryInfo = getMatchGamePlanPlayerInjuryInfo(player, match);
    const isInjured = Boolean(injuryInfo.isInjured);
    const injuryNote = isInjured
        ? (injuryInfo.shortLabel || injuryInfo.label || 'Skadet')
        : '';
    const ariaLabel = isOnPitch
        ? `${displayName}, på banen som ${pitchCode}${isInjured ? `, ${injuryNote}` : ''}. Bytt posisjon eller spiller.`
        : `${displayName}${isInjured ? `, ${injuryNote}` : ''}. Plasser på banen.`;
    const metaChips = [];
    if (isInjured) {
        metaChips.push(`<span class="match-bench-stripe-chip is-injured" title="${escapeMatchHtml(injuryNote)}">${escapeMatchHtml(injuryNote)}</span>`);
    }
    const overlayHtml = buildMatchGamePlanLineupCardOverlayHtml(match, player);
    const signalHtml = isOnPitch && pitchCode
        ? `<span class="match-bench-stripe-signal is-on-pitch" title="I startelleveren som ${escapeMatchHtml(pitchCode)}">${escapeMatchHtml(pitchCode)}</span>`
        : '<span class="match-bench-stripe-signal is-bench" title="Benk">Benk</span>';

    return `
        <button
            type="button"
            class="match-bench-player is-filled${isOnPitch ? ' is-on-pitch' : ''}${isInjured ? ' is-injured' : ''}"
            data-player-id="${escapeMatchHtml(player.id || '')}"${isOnPitch ? ` data-pitch-pos="${escapeMatchHtml(pitchPosId)}"` : ''}
            aria-label="${escapeMatchHtml(ariaLabel)}"
            onclick="window.openMatchGamePlanBenchPlayerSelect('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(player.id || '')}')"
        >
            <span class="match-bench-stripe-main" aria-hidden="true">
                <span class="match-bench-photo${photoUrl ? ' is-photo' : ''}">
                    ${photoUrl
                        ? `<img src="${escapeMatchHtml(photoUrl)}" alt="">`
                        : '<i class="fa-solid fa-user" aria-hidden="true"></i>'}
                </span>
                <span class="match-bench-stripe-copy">
                    <strong class="match-bench-stripe-name">${escapeMatchHtml(displayName)}</strong>
                    <span class="match-bench-stripe-meta">
                        ${metaChips.join('')}
                        ${overlayHtml}
                    </span>
                </span>
                ${signalHtml}
            </span>
        </button>
    `;
}

const MATCH_SQUAD_LINE_PITCH_SORT = {
    keeper: ['GK'],
    defence: ['VB', 'VS', 'MS', 'HS', 'HB'],
    midfield: ['DM', 'OM', 'PM'],
    attack: ['VK', 'SV', 'SP', 'SH', 'HK']
};

function getMatchSquadLinePitchSortIndex(match, player, lineKey) {
    const pitchPosId = getMatchGamePlanPlayerPitchPosId(match, player);
    if (!pitchPosId) return 1000;

    const formationId = getMatchGamePlanDraftFormation(match);
    const badgeLabel = getMatchGamePlanPositionBadgeLabel(pitchPosId, formationId);
    const order = MATCH_SQUAD_LINE_PITCH_SORT[lineKey] || [];
    const byLabel = order.indexOf(badgeLabel);
    if (byLabel !== -1) return byLabel;
    const byPosId = order.indexOf(pitchPosId);
    if (byPosId !== -1) return byPosId;
    return 500;
}

function compareMatchSquadLinePlayers(match, lineKey, left, right) {
    const leftIndex = getMatchSquadLinePitchSortIndex(match, left, lineKey);
    const rightIndex = getMatchSquadLinePitchSortIndex(match, right, lineKey);
    const leftOnPitch = leftIndex < 1000 ? 0 : 1;
    const rightOnPitch = rightIndex < 1000 ? 0 : 1;
    return leftOnPitch - rightOnPitch
        || leftIndex - rightIndex
        || matchSeasonJerseySort(left, match) - matchSeasonJerseySort(right, match)
        || String(left?.navn || '').localeCompare(String(right?.navn || ''), 'nb', { sensitivity: 'base' });
}

function buildMatchDetailSquadGroupHtml(match, row) {
    const count = Array.isArray(row.players) ? row.players.length : 0;
    return `
        <section class="match-bench-group match-bench-group-${row.key}" aria-label="${escapeMatchHtml(row.label)} ${count}">
            <div class="match-bench-group-title stats-kamp-summary-metric-heading">
                <span class="match-bench-group-title-label">${escapeMatchHtml(row.label)}</span>
                <span class="match-bench-group-title-count">${count}</span>
            </div>
            <div class="match-bench-row">
                ${row.players.map(player => buildMatchBenchPlayerHtml(match, player)).join('')}
            </div>
        </section>
    `;
}

function buildMatchDetailSquadListHtml(match) {
    const selectedPlayers = getMatchDetailAttendingPlayers(match);
    const benchPositionRows = [
        { key: 'keeper', label: 'Keeper', categories: ['K'], players: [] },
        { key: 'defence', label: 'Forsvar', categories: ['F'], players: [] },
        { key: 'midfield', label: 'Midtbane', categories: ['M'], players: [] },
        { key: 'attack', label: 'Angrep', categories: ['A'], players: [] }
    ];

    selectedPlayers.forEach(player => {
        const category = getMatchDetailSquadPlayerCategory(match, player);
        const row = benchPositionRows.find(positionRow => positionRow.categories.includes(category)) || benchPositionRows[2];
        row.players.push(player);
    });

    benchPositionRows.forEach((row) => {
        row.players.sort((left, right) => compareMatchSquadLinePlayers(match, row.key, left, right));
    });

    if (!selectedPlayers.length) {
        const emptyMessage = typeof window.getMatchSquadEmptyMessage === 'function'
            ? window.getMatchSquadEmptyMessage(match)
            : 'Ingen spillere i kamptroppen. Trykk oppmøte for å registrere.';
        return `
            <div class="match-bench-empty">
                <i class="fa-solid fa-clipboard-user"></i>
                <span>${escapeMatchHtml(emptyMessage)}</span>
            </div>
        `;
    }

    const [keeperRow, defenceRow, midfieldRow, attackRow] = benchPositionRows;
    return `
        <div class="match-detail-squad-columns" aria-label="Kamptropp etter linje">
            <div class="match-detail-squad-column match-detail-squad-column-back">
                ${buildMatchDetailSquadGroupHtml(match, keeperRow)}
                ${buildMatchDetailSquadGroupHtml(match, defenceRow)}
            </div>
            <div class="match-detail-squad-column match-detail-squad-column-mid">
                ${buildMatchDetailSquadGroupHtml(match, midfieldRow)}
            </div>
            <div class="match-detail-squad-column match-detail-squad-column-fwd">
                ${buildMatchDetailSquadGroupHtml(match, attackRow)}
            </div>
        </div>
    `;
}

function syncMatchDetailSquadCardSizeToPitch() {
    // Kamptropp bruker stripe-rader (ikke FIFA-kort synket til pitch-bredde).
}

function renderMatchDetailSquadList(match) {
    const list = document.querySelector('.match-detail-squad-list');
    if (!list || !match) return;
    list.innerHTML = buildMatchDetailSquadListHtml(match);

    const panel = document.querySelector('#kampdetaljer-info [data-match-panel="kamptropp"]');
    const statusTotal = panel?.querySelector('[data-kamptropp-status-total]');
    if (statusTotal) {
        statusTotal.outerHTML = buildMatchKamptroppStatusTotalHtml(match);
    }
    const teaser = panel?.querySelector('.match-game-card-teaser');
    if (teaser) {
        teaser.textContent = getMatchKamptroppPanelTeaserText(match);
    }

    applyMatchGamePlanSamspillZoneFocus(match);
}

function getMatchGamePlanRoleLabel(slot) {
    return matchGamePlanRoleLabels[slot] || slot;
}

function getMatchGamePlanAddLabel(posId) {
    if (posId === 'GK') return 'Legg til målvakt';
    if (['VB', 'VMS', 'HMS', 'HB'].includes(posId)) return 'Legg til forsvarer';
    if (['DM', 'OM', 'PM'].includes(posId)) return 'Legg til midtbane';
    return 'Legg til angriper';
}

function buildMatchGamePlanNodeHtml(match, posId, coords) {
    const selectedPlayer = getMatchGamePlanLineup(match)[posId] || null;
    const playerNameHtml = selectedPlayer
        ? `<span class="match-game-plan-node-name">${escapeMatchHtml(getMatchGamePlanPlayerShortName(selectedPlayer))}</span>`
        : '';

    return `
        <button
            type="button"
            class="match-game-plan-node match-game-plan-node-${escapeMatchHtml(posId).toLowerCase()} ${selectedPlayer ? 'is-filled' : ''}"
            style="top: ${coords.top}; left: ${coords.left};"
            onclick="window.openMatchGamePlanPlayerSelect('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(posId)}')"
            data-game-plan-node="${escapeMatchHtml(posId)}"
            aria-label="Velg spiller for ${escapeMatchHtml(posId)}"
        >
            <span class="player-node-pos">${escapeMatchHtml(posId)}</span>
            ${playerNameHtml}
        </button>
    `;
}

function getMatchGamePlanLineupOverlayState(match) {
    window.matchGamePlanLineupOverlays = window.matchGamePlanLineupOverlays || {};
    if (!match?.id) {
        return { samspill: false, bidrag: false, startBenk: false, form: false };
    }

    if (!window.matchGamePlanLineupOverlays[match.id]) {
        window.matchGamePlanLineupOverlays[match.id] = {
            samspill: false,
            bidrag: false,
            startBenk: false,
            form: false
        };
    }

    const state = window.matchGamePlanLineupOverlays[match.id];
    if (state.kjemi && !state.samspill) {
        state.samspill = state.kjemi;
        delete state.kjemi;
    }

    return state;
}

function buildMatchGamePlanSamspillInfoButtonHtml() {
    return `
        <button
            type="button"
            class="match-game-plan-samspill-info-btn"
            onclick="event.stopPropagation(); window.openSamspillInfoModal()"
            title="Slik leses samspillanalysen"
            aria-label="Slik leses samspillanalysen"
        >
            <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
        </button>
    `;
}

function buildMatchGamePlanSamspillAnalysisTitleHtml() {
    return `
        <div class="match-game-plan-samspill-analysis-heading">
            <h4 class="match-game-plan-samspill-analysis-title">Samspillanalyse</h4>
        </div>
    `;
}

function removeMatchGamePlanSamspillPanelsDom() {
    document.querySelectorAll(
        '.match-detail-lineup-builder [data-samspill-panels], .match-detail-squad-lineup [data-samspill-panels], .match-detail-squad-players [data-samspill-panels], [data-samspill-summary], [data-samspill-analysis]'
    ).forEach((element) => element.remove());
}

function isMatchGamePlanSamspillSummaryVisible(_builder, overlayState) {
    return !!(overlayState?.samspill);
}

function getMatchGamePlanOverlayStateClasses(match) {
    const overlayState = getMatchGamePlanLineupOverlayState(match);
    const classes = [];
    if (overlayState.samspill) classes.push('is-show-samspill');
    if (overlayState.bidrag) classes.push('is-show-bidrag');
    if (overlayState.startBenk) classes.push('is-show-start-benk');
    if (overlayState.form) classes.push('is-show-form');
    return classes;
}

function getMatchGamePlanLineupBuilderClass(match) {
    return ['match-detail-lineup-builder', ...getMatchGamePlanOverlayStateClasses(match)].join(' ');
}

function applyMatchGamePlanLineupOverlayClasses(match) {
    const overlayClasses = getMatchGamePlanOverlayStateClasses(match);
    const targets = [
        document.querySelector('.match-detail-lineup-builder'),
        document.querySelector('.match-detail-squad-section')
    ].filter(Boolean);

    targets.forEach(element => {
        element.classList.remove('is-show-samspill', 'is-show-kjemi', 'is-show-bidrag', 'is-show-start-benk', 'is-show-form');
        overlayClasses.forEach(className => element.classList.add(className));
    });
    applyMatchGamePlanSamspillZoneFocus(match);
}

function isMatchPlayedForStartBenchStats(match) {
    if (!match?.result || match.result === 'Ikke spilt') return false;
    return String(match.result).includes('-');
}

function matchHasSavedLineup(match) {
    if (match?.lineup && Object.values(match.lineup).some(Boolean)) return true;
    if (match?.lineupRefs && Object.values(match.lineupRefs).some(Boolean)) return true;
    return false;
}

function isPlayerInSavedStartingLineup(match, player) {
    if (!player || !match) return false;

    const hasLineupRefs = match.lineupRefs
        && typeof match.lineupRefs === 'object'
        && Object.values(match.lineupRefs).some(Boolean);
    if (hasLineupRefs) {
        return Object.values(match.lineupRefs).some(ref => (
            ref && typeof window.playerRefMatches === 'function' && window.playerRefMatches(ref, player)
        ));
    }

    if (match.lineup && typeof match.lineup === 'object') {
        return Object.values(match.lineup).some(entry => {
            if (!entry) return false;
            if (typeof entry === 'string') {
                return typeof window.playerRefMatches === 'function' && window.playerRefMatches(entry, player);
            }
            return typeof window.playerRefMatches === 'function'
                && window.playerRefMatches(entry.id || entry.navn, player);
        });
    }

    return false;
}

let playerStartBenchCountsCache = { key: '', map: null };

function getPlayerStartBenchCountsCacheKey(teamName, currentMatch) {
    return [
        currentMatch?.id || '',
        currentMatch?.date || '',
        teamName || '',
        (window.activeMatches || []).length
    ].join('|');
}

function getPlayerStartBenchCounts(player, teamName, currentMatch) {
    if (!player) return { starts: 0, bench: 0 };

    const cacheKey = getPlayerStartBenchCountsCacheKey(teamName, currentMatch);
    if (!playerStartBenchCountsCache.map || playerStartBenchCountsCache.key !== cacheKey) {
        playerStartBenchCountsCache = { key: cacheKey, map: new Map() };
    }
    const playerKey = String(player.id || player.navn || '').trim();
    if (playerKey && playerStartBenchCountsCache.map.has(playerKey)) {
        return playerStartBenchCountsCache.map.get(playerKey);
    }

    const currentMatchId = currentMatch?.id || null;
    const currentMatchDate = currentMatch?.date ? new Date(currentMatch.date) : null;
    if (currentMatchDate) currentMatchDate.setHours(0, 0, 0, 0);

    let starts = 0;
    let bench = 0;

    (window.activeMatches || []).forEach(match => {
        if (currentMatchId && match.id === currentMatchId) return;
        if (teamName && match.matchGroup !== teamName) return;
        if (!isMatchPlayedForStartBenchStats(match)) return;
        if (!matchHasSavedLineup(match)) return;

        if (currentMatchDate && match.date) {
            const matchDate = new Date(match.date);
            matchDate.setHours(0, 0, 0, 0);
            if (matchDate >= currentMatchDate) return;
        }

        if (typeof window.isPlayerAttending !== 'function' || !window.isPlayerAttending(match.attendance, player)) return;

        if (isPlayerInSavedStartingLineup(match, player)) {
            starts += 1;
            return;
        }

        bench += 1;
    });

    const result = { starts, bench };
    if (playerKey) playerStartBenchCountsCache.map.set(playerKey, result);
    return result;
}

function getMatchGamePlanBidragToneClass(value) {
    const kampbidrag = Number(value) || 0;
    if (kampbidrag <= 0) return 'is-muted';
    if (kampbidrag > 15) return 'is-high';
    if (kampbidrag >= 10) return 'is-mid';
    return 'is-low';
}

function getMatchGamePlanSamspillFilter(match) {
    // Exclude the match being planned so a saved XI cannot self-justify
    // and wipe bench-upgrade suggestions on the pitch chips.
    const filter = {
        historicalOnly: true,
        excludeMatchId: match?.id || null,
        seasonYear: typeof window.getActivitySeasonYear === 'function'
            ? window.getActivitySeasonYear(match)
            : null
    };
    if (match?.matchGroup) filter.teamName = match.matchGroup;
    else filter.teamName = null;
    return filter;
}

function buildMatchGamePlanLineupCardOverlayHtml(match, player) {
    if (!player) return '';

    const teamName = match?.matchGroup || player.spillerLag || '';
    const { starts, bench } = getPlayerStartBenchCounts(player, teamName, match);

    return `
        <span class="match-game-plan-lineup-card-overlays" aria-hidden="true">
            ${buildMatchGamePlanBidragValueHtml(player, match)}
            <span class="match-game-plan-lineup-card-overlay match-game-plan-lineup-card-overlay-start-benk">
                <span class="match-game-plan-lineup-card-overlay-start">${starts}</span><span class="match-game-plan-lineup-card-overlay-sep">/</span><span class="match-game-plan-lineup-card-overlay-bench">${bench}</span>
            </span>
            ${buildMatchGamePlanFormValueHtml(player, match)}
        </span>
    `;
}

function getMatchGamePlanLineupOverlayMenuLabel(match) {
    const overlayState = getMatchGamePlanLineupOverlayState(match);
    const activeLabels = matchGamePlanLineupOverlayOptions
        .filter(option => overlayState[option.id])
        .map(option => option.label);

    return activeLabels.length ? activeLabels.join(', ') : 'Av';
}

function buildMatchGamePlanLineupViewSegmentHtml(match, options = {}) {
    const {
        includeSamspill = false,
        includePlayerOverlays = false,
        ariaLabel = 'Visning',
        extraClass = '',
        buttonClass = ''
    } = options;
    const overlayState = getMatchGamePlanLineupOverlayState(match);
    const viewOptions = [];

    if (includeSamspill) {
        viewOptions.push({
            id: 'samspill',
            label: 'Samspill',
            icon: 'fa-share-nodes',
            active: Boolean(overlayState.samspill)
        });
    }

    if (includePlayerOverlays) {
        matchGamePlanLineupOverlayOptions.forEach(option => {
            viewOptions.push({
                id: option.id,
                label: option.label,
                icon: option.icon || '',
                text: option.text || '',
                active: Boolean(overlayState[option.id])
            });
        });
    }

    if (!viewOptions.length) return '';

    return `
        <div class="match-game-plan-lineup-view-segment${extraClass ? ` ${extraClass}` : ''}" data-lineup-view-segment data-match-id="${escapeMatchHtml(match.id)}" role="group" aria-label="${escapeMatchHtml(ariaLabel)}">
            ${viewOptions.map(option => {
                const content = option.text
                    ? `<span class="match-game-plan-lineup-overlay-btn-text">${escapeMatchHtml(option.text)}</span>`
                    : option.icon
                        ? `<i class="fa-solid ${escapeMatchHtml(option.icon)}" aria-hidden="true"></i>`
                        : escapeMatchHtml(option.label);
                return `
                <button
                    type="button"
                    class="match-game-plan-lineup-overlay-btn${buttonClass ? ` ${buttonClass}` : ''}${option.active ? ' is-active' : ''}${option.text ? ' has-text' : ''}"
                    data-lineup-view-toggle="${escapeMatchHtml(option.id)}"
                    aria-pressed="${option.active ? 'true' : 'false'}"
                    title="${escapeMatchHtml(option.label)}"
                    aria-label="${escapeMatchHtml(option.label)}"
                >${content}</button>`;
            }).join('')}
        </div>
    `;
}

function buildMatchGamePlanSquadOverlaySegmentHtml(match) {
    const overlaysHtml = buildMatchGamePlanLineupViewSegmentHtml(match, {
        includePlayerOverlays: true,
        ariaLabel: 'Spillerinfo',
        extraClass: 'match-detail-squad-overlay-segment',
        buttonClass: 'blknapp is-icon'
    });
    const updateBtnHtml = `
        <span class="match-detail-squad-overlay-sep" aria-hidden="true"></span>
        <button
            type="button"
            class="blknapp match-squad-update-btn has-text"
            data-match-action="attendance"
            data-match-id="${escapeMatchHtml(match.id)}"
            title="Oppdater oppmøte"
            aria-label="Oppdater oppmøte"
        ><i class="fa-solid fa-user-check" aria-hidden="true"></i><span class="match-squad-update-btn-text">Oppmøte</span></button>
    `;
    return `${overlaysHtml}${updateBtnHtml}`;
}

function syncMatchGamePlanLineupViewSegmentUi(match) {
    if (!match) return;

    const overlayState = getMatchGamePlanLineupOverlayState(match);
    document.querySelectorAll('[data-lineup-view-segment]').forEach(segment => {
        segment.querySelectorAll('[data-lineup-view-toggle]').forEach(button => {
            const viewKey = button.dataset.lineupViewToggle;
            const isActive = viewKey === 'samspill'
                ? Boolean(overlayState.samspill)
                : Boolean(overlayState[viewKey]);
            button.classList.toggle('is-active', isActive);
            button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
    });
}

function buildMatchGamePlanLineupClearBtnHtml(match) {
    const playerCount = getMatchGamePlanDraftLineupPlayerCount(match);
    const isArmed = playerCount > 0 && window._lineupClearArmedMatchId === match.id;

    return `
        <button
            type="button"
            class="match-game-plan-lineup-clear-btn${isArmed ? ' is-armed' : ''}"
            aria-label="${playerCount === 0
                ? 'Nullstill lagoppstilling (ingen spillere på banen)'
                : (isArmed ? 'Bekreft: tøm banen' : 'Nullstill lagoppstilling')}"
            title="${playerCount === 0
                ? 'Ingen spillere å fjerne'
                : (isArmed ? 'Trykk igjen for å bekrefte at banen tømmes' : 'Trykk to ganger for å tømme banen')}"
            ${playerCount === 0 ? 'disabled' : ''}
            onclick="window.clearMatchGamePlanLineup('${escapeMatchJsString(match.id)}')"
        >
            <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
        </button>
    `;
}

function buildMatchGamePlanLineupSaveBtnHtml(match) {
    const isDirty = checkMatchGamePlanDraftDirty(match);
    return `
        <button
            type="button"
            class="match-game-plan-lineup-save-btn${isDirty ? ' is-dirty' : ''}"
            aria-label="${isDirty ? 'Lagre lagoppstilling' : 'Lagoppstilling lagret'}"
            title="${isDirty ? 'Ulagrede endringer — trykk for å lagre' : 'Ingen ulagrede endringer'}"
            onclick="window.completeMatchGamePlanLineup('${escapeMatchJsString(match.id)}')"
        >
            <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i>
            <span class="match-game-plan-lineup-save-label">${isDirty ? 'Lagre' : 'Lagret'}</span>
        </button>
    `;
}

function buildMatchGamePlanLineupToolbarHtml(match) {
    const overlaysHtml = buildMatchGamePlanLineupViewSegmentHtml(match, {
        includeSamspill: true,
        includePlayerOverlays: true,
        ariaLabel: 'Visning',
        extraClass: 'match-detail-lineup-overlay-segment'
    });
    return `
        <div class="match-game-plan-lineup-toolbar">
            ${buildMatchGamePlanFormationPickerHtml(match)}
            ${overlaysHtml}
            <div class="match-game-plan-lineup-actions">
                ${buildMatchGamePlanLineupClearBtnHtml(match)}
                ${buildMatchGamePlanLineupSaveBtnHtml(match)}
            </div>
        </div>
    `;
}

function clearMatchGamePlanDropdownPanelPosition(panel) {
    if (!panel) return;
    panel.style.position = '';
    panel.style.left = '';
    panel.style.top = '';
    panel.style.right = '';
    panel.style.minWidth = '';
    panel.style.maxHeight = '';
    panel.style.overflowY = '';
    panel.style.marginTop = '';
    panel.style.zIndex = '';
}

function positionMatchGamePlanDropdownPanel(menu) {
    if (!menu) return;

    const trigger = menu.querySelector('[data-formation-action="toggle"], [data-lineup-stats-action="toggle"]');
    const panel = menu.querySelector('[data-formation-menu-panel], [data-lineup-stats-menu-panel]');
    if (!trigger || !panel || panel.hidden) return;

    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const viewportPadding = 8;
    const minWidth = Math.max(rect.width, 7.5 * 16);

    panel.style.position = 'fixed';
    panel.style.minWidth = `${minWidth}px`;
    panel.style.right = 'auto';
    panel.style.marginTop = '0';
    panel.style.zIndex = '120';
    panel.style.maxHeight = `${Math.max(8 * 16, window.innerHeight - rect.bottom - gap - viewportPadding)}px`;
    panel.style.overflowY = 'auto';

    // Measure after making visible/fixed so width is accurate.
    const panelWidth = Math.max(panel.getBoundingClientRect().width, minWidth);
    let left = rect.left;
    left = Math.max(viewportPadding, Math.min(left, window.innerWidth - panelWidth - viewportPadding));

    let top = rect.bottom + gap;
    const panelHeight = panel.getBoundingClientRect().height;
    if (top + panelHeight > window.innerHeight - viewportPadding && rect.top > panelHeight + gap + viewportPadding) {
        top = rect.top - panelHeight - gap;
    }

    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
}

function repositionOpenMatchGamePlanDropdownMenus() {
    document.querySelectorAll('[data-formation-menu].is-open, [data-lineup-stats-menu].is-open')
        .forEach(menu => positionMatchGamePlanDropdownPanel(menu));
}

function ensureMatchGamePlanDropdownRepositionBound() {
    if (window.matchGamePlanDropdownRepositionBound) return;
    window.matchGamePlanDropdownRepositionBound = true;

    window.addEventListener('resize', repositionOpenMatchGamePlanDropdownMenus);
    document.addEventListener('scroll', repositionOpenMatchGamePlanDropdownMenus, true);
}

function closeMatchGamePlanLineupDropdownMenus(exceptMenu = null) {
    document.querySelectorAll('[data-formation-menu].is-open, [data-lineup-stats-menu].is-open').forEach(menu => {
        if (exceptMenu && menu === exceptMenu) return;

        menu.classList.remove('is-open');
        const trigger = menu.querySelector('[data-formation-action="toggle"], [data-lineup-stats-action="toggle"]');
        const panel = menu.querySelector('[data-formation-menu-panel], [data-lineup-stats-menu-panel]');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
        if (panel) {
            panel.hidden = true;
            clearMatchGamePlanDropdownPanelPosition(panel);
        }
    });
}

function setMatchGamePlanLineupDropdownMenuOpen(menu, isOpen) {
    if (!menu) return;

    const trigger = menu.querySelector('[data-formation-action="toggle"], [data-lineup-stats-action="toggle"]');
    const panel = menu.querySelector('[data-formation-menu-panel], [data-lineup-stats-menu-panel]');

    if (isOpen) {
        closeMatchGamePlanLineupDropdownMenus(menu);
        menu.classList.add('is-open');
        if (trigger) trigger.setAttribute('aria-expanded', 'true');
        if (panel) {
            panel.hidden = false;
            positionMatchGamePlanDropdownPanel(menu);
            ensureMatchGamePlanDropdownRepositionBound();
            requestAnimationFrame(() => positionMatchGamePlanDropdownPanel(menu));
        }
        return;
    }

    menu.classList.remove('is-open');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    if (panel) {
        panel.hidden = true;
        clearMatchGamePlanDropdownPanelPosition(panel);
    }
}

function closeMatchGamePlanFormationMenus(exceptMenu = null) {
    closeMatchGamePlanLineupDropdownMenus(exceptMenu);
}

function setMatchGamePlanFormationMenuOpen(menu, isOpen) {
    setMatchGamePlanLineupDropdownMenuOpen(menu, isOpen);
}

function ensureMatchGamePlanFormationMenuEventsBound() {
    if (window.matchGamePlanFormationMenuBound) return;

    window.matchGamePlanFormationMenuBound = true;
    document.addEventListener('click', (event) => {
        const toggleBtn = event.target.closest('[data-formation-action="toggle"]');
        if (toggleBtn) {
            event.stopPropagation();
            const menu = toggleBtn.closest('[data-formation-menu]');
            setMatchGamePlanFormationMenuOpen(menu, !menu?.classList.contains('is-open'));
            return;
        }

        const selectBtn = event.target.closest('[data-formation-action="select"]');
        if (selectBtn) {
            event.stopPropagation();
            const menu = selectBtn.closest('[data-formation-menu]');
            const matchId = menu?.dataset.matchId;
            const formationId = selectBtn.dataset.formationId;
            if (matchId && formationId) {
                closeMatchGamePlanLineupDropdownMenus();
                window.setMatchGamePlanFormation(matchId, formationId);
            }
            return;
        }

        const viewToggleBtn = event.target.closest('[data-lineup-view-toggle]');
        if (viewToggleBtn) {
            event.stopPropagation();
            const matchId = viewToggleBtn.closest('[data-lineup-view-segment], [data-samspill-control]')?.dataset.matchId;
            const viewKey = viewToggleBtn.dataset.lineupViewToggle;
            if (matchId && viewKey) {
                window.toggleMatchGamePlanLineupView(matchId, viewKey);
            }
            return;
        }

        if (!event.target.closest('[data-formation-menu], [data-lineup-view-segment]')) {
            closeMatchGamePlanLineupDropdownMenus();
        }
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeMatchGamePlanLineupDropdownMenus();
    });
}
window.ensureMatchGamePlanFormationMenuEventsBound = ensureMatchGamePlanFormationMenuEventsBound;

function buildMatchGamePlanFormationPickerHtml(match) {
    const activeFormation = getMatchGamePlanDraftFormation(match);

    return `
        <div class="match-game-plan-formation-menu" data-formation-menu data-match-id="${escapeMatchHtml(match.id)}">
            <button
                type="button"
                class="match-game-plan-formation-trigger"
                data-formation-action="toggle"
                aria-haspopup="listbox"
                aria-expanded="false"
                aria-label="Velg formasjon, valgt ${escapeMatchHtml(activeFormation)}"
            >
                <span class="match-game-plan-formation-trigger-value">${escapeMatchHtml(activeFormation)}</span>
                <i class="fa-solid fa-chevron-down match-game-plan-formation-trigger-chevron" aria-hidden="true"></i>
            </button>
            <div class="match-game-plan-formation-dropdown" role="listbox" aria-label="Formasjoner" hidden data-formation-menu-panel>
                ${Object.keys(matchGamePlanFormations).map(formationId => `
                    <button
                        type="button"
                        class="match-game-plan-formation-option ${activeFormation === formationId ? 'is-active' : ''}"
                        role="option"
                        aria-selected="${activeFormation === formationId ? 'true' : 'false'}"
                        data-formation-action="select"
                        data-formation-id="${escapeMatchHtml(formationId)}"
                    >${escapeMatchHtml(formationId)}</button>
                `).join('')}
            </div>
        </div>
    `;
}

function getMatchGamePlanSamspillZoneSelectionId(match) {
    const overlayState = getMatchGamePlanLineupOverlayState(match);
    if (!overlayState.samspill) return 'av';

    const zoneId = getMatchGamePlanSamspillZoneFocus(match);
    return zoneId || 'alle';
}

function getMatchGamePlanSamspillZoneSelectionLabel(match) {
    const selectionId = getMatchGamePlanSamspillZoneSelectionId(match);
    const option = matchGamePlanSamspillZoneOptions.find(entry => entry.id === selectionId);
    return option?.label || 'Av';
}

function buildMatchGamePlanSamspillControlHtml(match) {
    const samspillOn = Boolean(getMatchGamePlanLineupOverlayState(match).samspill);

    return `
        <div class="match-game-plan-samspill-control" data-samspill-control data-match-id="${escapeMatchHtml(match.id)}">
            <div class="match-game-plan-samspill-control-shell${samspillOn ? ' is-active' : ''}">
                <button
                    type="button"
                    class="match-game-plan-samspill-control-toggle${samspillOn ? ' is-active' : ''}"
                    data-lineup-view-toggle="samspill"
                    aria-pressed="${samspillOn ? 'true' : 'false'}"
                    title="Samspill"
                    aria-label="Samspill"
                >Samspill</button>
            </div>
        </div>
    `;
}

function syncMatchGamePlanSamspillZonePickerUi(match) {
    const control = document.querySelector('[data-samspill-control]');
    if (!control || !match) return;

    const samspillOn = Boolean(getMatchGamePlanLineupOverlayState(match).samspill);
    const shell = control.querySelector('.match-game-plan-samspill-control-shell');
    const toggleBtn = control.querySelector('[data-lineup-view-toggle="samspill"]');

    if (shell) shell.classList.toggle('is-active', samspillOn);
    if (toggleBtn) {
        toggleBtn.classList.toggle('is-active', samspillOn);
        toggleBtn.setAttribute('aria-pressed', samspillOn ? 'true' : 'false');
    }
}

function buildMatchGamePlanStarterCardNodeHtml(match, posId, coords) {
    const selectedPlayer = getMatchGamePlanDraftLineup(match)[posId] || null;
    const positionLabel = getMatchGamePlanPositionLabel(posId);
    const positionBadge = getMatchGamePlanPositionBadgeLabel(posId, getMatchGamePlanDraftFormation(match));
    const photoUrl = selectedPlayer ? getMatchGamePlanPlayerPhotoUrl(selectedPlayer) : '';
    const cardLabel = selectedPlayer ? getMatchGamePlanPlayerLastName(selectedPlayer) : '';
    const selectedInjuryInfo = getMatchGamePlanPlayerInjuryInfo(selectedPlayer, match);
    const isInjured = Boolean(selectedInjuryInfo.isInjured);
    const badgeHtml = selectedPlayer
        ? buildMatchGamePlanPosBadgeHtml(positionBadge, selectedPlayer, { showPositionWhenInjured: true, match })
        : buildMatchGamePlanPosBadgeHtml(positionBadge);
    const overlayHtml = buildMatchGamePlanLineupCardOverlayHtml(match, selectedPlayer);

    return `
        <div
            class="match-game-plan-lineup-card ${selectedPlayer ? 'is-filled' : 'is-empty'}${posId === 'GK' ? ' is-pitch-bottom' : ''}${isInjured ? ' is-injured' : ''}"
            style="top: ${coords.top}; left: ${coords.left};"
            data-game-plan-node="${escapeMatchHtml(posId)}"
        >
            <span class="match-game-plan-lineup-visual" aria-hidden="true">
                ${selectedPlayer ? `
                    <span class="match-game-plan-lineup-photo-area">
                        <span class="match-game-plan-lineup-photo">
                            ${photoUrl
                                ? `<img src="${escapeMatchHtml(photoUrl)}" alt="">`
                                : '<i class="fa-solid fa-user" aria-hidden="true"></i>'}
                            ${badgeHtml}
                        </span>
                        ${overlayHtml}
                    </span>
                ` : `
                    <span class="match-game-plan-lineup-empty-slot">
                        <span class="match-game-plan-lineup-empty-add" aria-hidden="true"></span>
                        ${badgeHtml}
                    </span>
                `}
                <strong>${selectedPlayer ? escapeMatchHtml(cardLabel) : ''}</strong>
            </span>
            <button
                type="button"
                class="match-game-plan-lineup-select"
                aria-label="Velg spiller for ${escapeMatchHtml(positionLabel)}"
                onclick="window.openMatchGamePlanPlayerSelect('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(posId)}')"
            ></button>
        </div>
    `;
}

function collectMatchGamePlanSamspillPairs(match) {
    const formationId = getMatchGamePlanDraftFormation(match);
    const useFormationConnections = typeof window.hasMatchGamePlanSamspillConnections === 'function'
        && window.hasMatchGamePlanSamspillConnections(formationId);
    const connections = typeof window.getMatchGamePlanSamspillConnections === 'function'
        ? window.getMatchGamePlanSamspillConnections(formationId)
        : [];
    const lineup = getMatchGamePlanDraftLineup(match);
    const chemOptions = getMatchGamePlanSamspillFilter(match);

    return connections.map(([posA, posB]) => {
        const playerA = lineup[posA];
        const playerB = lineup[posB];
        if (!playerA || !playerB) return null;

        const samspill = typeof window.getDuoSamspill === 'function'
            ? window.getDuoSamspill(playerA, playerB, {
                ...chemOptions,
                posA,
                posB
            })
            : null;
        if (!samspill || (!samspill.shouldDraw && !useFormationConnections)) return null;

        return {
            posA,
            posB,
            status: samspill.status || samspill.tone,
            score: samspill.score,
            relevance: samspill.positionalRelevance,
            reason: samspill.reason || samspill.tooltip
        };
    }).filter(Boolean);
}

const matchGamePlanSamspillZonePositionsByFormation = {
    default: {
        forsvar: ['GK', 'VB', 'VMS', 'HMS', 'HB'],
        midtbane: ['DM', 'OM', 'PM'],
        angrep: ['VK', 'SP', 'PM', 'HK'],
        venstre: ['VB', 'VMS', 'OM', 'SP', 'VK'],
        sentral: ['VMS', 'HMS', 'OM', 'DM', 'SP', 'PM'],
        hoyre: ['HB', 'HMS', 'HK', 'PM', 'DM']
    },
    '4-3-3': {
        forsvar: ['GK', 'VB', 'VMS', 'HMS', 'HB'],
        midtbane: ['DM', 'OM', 'PM'],
        angrep: ['VK', 'SP', 'HK'],
        venstre: ['VB', 'VMS', 'OM', 'VK'],
        sentral: ['GK', 'VMS', 'HMS', 'DM', 'SP'],
        hoyre: ['HB', 'HMS', 'PM', 'HK']
    },
    '4-2-3-1': {
        forsvar: ['GK', 'VB', 'VMS', 'HMS', 'HB'],
        midtbane: ['OM', 'DM', 'PM'],
        angrep: ['VK', 'PM', 'HK', 'SP'],
        venstre: ['VB', 'VMS', 'OM', 'VK'],
        sentral: ['VMS', 'HMS', 'OM', 'DM', 'PM', 'SP'],
        hoyre: ['HB', 'HMS', 'DM', 'HK']
    },
    '4-5-1': {
        forsvar: ['GK', 'VB', 'VMS', 'HMS', 'HB'],
        midtbane: ['VK', 'OM', 'DM', 'PM', 'HK'],
        angrep: ['SP', 'VK', 'OM', 'PM', 'HK'],
        venstre: ['VB', 'VMS', 'VK', 'OM'],
        sentral: ['VMS', 'HMS', 'OM', 'DM', 'PM', 'SP'],
        hoyre: ['HB', 'HMS', 'HK', 'PM']
    },
    '3-4-1-2': {
        forsvar: ['GK', 'VMS', 'MS', 'HMS'],
        midtbane: ['OM', 'DM', 'PM'],
        angrep: ['VK', 'HK', 'SP', 'SP2'],
        venstre: ['VMS', 'VK', 'OM', 'SP', 'PM'],
        sentral: ['GK', 'VMS', 'MS', 'HMS', 'OM', 'DM', 'PM', 'SP', 'SP2'],
        hoyre: ['HMS', 'HK', 'DM', 'SP2', 'PM']
    }
};

function getMatchGamePlanSamspillZonePositions(matchOrFormationId) {
    const formationId = typeof matchOrFormationId === 'string'
        ? matchOrFormationId
        : getMatchGamePlanDraftFormation(matchOrFormationId);
    return matchGamePlanSamspillZonePositionsByFormation[formationId]
        || matchGamePlanSamspillZonePositionsByFormation.default;
}

const matchGamePlanSamspillZoneBenchCategories = {
    forsvar: ['K', 'F'],
    midtbane: ['M'],
    angrep: ['A'],
    venstre: ['F', 'M'],
    sentral: ['K', 'F', 'M', 'A'],
    hoyre: ['F', 'M', 'A']
};

function isMatchGamePlanPitchPositionInSamspillZone(posId, zoneId, match) {
    const positions = getMatchGamePlanSamspillZonePositions(match);
    return Boolean(zoneId && positions[zoneId]?.includes(posId));
}

function isMatchGamePlanBenchPlayerInSamspillZone(match, player, zoneId) {
    if (!zoneId || !player) return false;

    const pitchPosId = getMatchGamePlanPlayerPitchPosId(match, player);
    if (pitchPosId) {
        return isMatchGamePlanPitchPositionInSamspillZone(pitchPosId, zoneId, match);
    }

    const categories = matchGamePlanSamspillZoneBenchCategories[zoneId] || [];
    const category = getMatchDetailPositionCategory(getMatchSeasonPlayerView(player, match).pos1);
    return Boolean(category && categories.includes(category));
}

function getMatchGamePlanSamspillZoneFocus(match) {
    if (!match?.id) return null;
    window.matchGamePlanSamspillZoneFocus = window.matchGamePlanSamspillZoneFocus || {};
    return window.matchGamePlanSamspillZoneFocus[match.id] || null;
}

function isMatchGamePlanSamspillPairInZone(posA, posB, zoneId, match) {
    if (!zoneId) return true;
    return isMatchGamePlanPitchPositionInSamspillZone(posA, zoneId, match)
        && isMatchGamePlanPitchPositionInSamspillZone(posB, zoneId, match);
}

function setMatchGamePlanSamspillZoneFocus(match, zoneId) {
    if (!match?.id) return;
    window.matchGamePlanSamspillZoneFocus = window.matchGamePlanSamspillZoneFocus || {};
    const current = window.matchGamePlanSamspillZoneFocus[match.id];
    if (current === zoneId) {
        delete window.matchGamePlanSamspillZoneFocus[match.id];
    } else {
        getMatchGamePlanLineupOverlayState(match).samspill = true;
        window.matchGamePlanSamspillZoneFocus[match.id] = zoneId;
    }
    applyMatchGamePlanLineupOverlayClasses(match);
    syncMatchGamePlanSamspillZonePickerUi(match);
    if (typeof window.drawMatchGamePlanChemistryLines === 'function') {
        requestAnimationFrame(() => window.drawMatchGamePlanChemistryLines(match));
    }
}

function clearMatchGamePlanSamspillZoneFocus(match) {
    if (!match?.id) return;
    window.matchGamePlanSamspillZoneFocus = window.matchGamePlanSamspillZoneFocus || {};
    delete window.matchGamePlanSamspillZoneFocus[match.id];
    applyMatchGamePlanSamspillZoneFocus(match);
    syncMatchGamePlanSamspillZonePickerUi(match);
}

function findBenchPlayerElementMatch(match, benchEl) {
    const attendingPlayers = getMatchDetailAttendingPlayers(match);
    const playerId = benchEl.dataset.playerId;
    if (playerId) {
        const byId = attendingPlayers.find(player => player.id === playerId);
        if (byId) return byId;
    }

    const pitchPos = benchEl.dataset.pitchPos;
    if (pitchPos) {
        const lineupPlayer = getMatchGamePlanDraftLineup(match)[pitchPos];
        if (lineupPlayer) return lineupPlayer;
    }

    return null;
}

const MATCH_GAME_PLAN_ZONE_DIM_FILTER = 'brightness(0.48) saturate(0.9)';

function resetMatchGamePlanSamspillZoneFocusVisualTarget(element) {
    element.querySelectorAll('.match-game-plan-lineup-photo, .match-bench-photo').forEach(photo => {
        photo.style.removeProperty('filter');
        photo.querySelectorAll('img, i').forEach(node => {
            node.style.removeProperty('filter');
            node.style.removeProperty('opacity');
        });
    });
    element.querySelectorAll('.match-game-plan-lineup-card-overlays').forEach(overlays => {
        overlays.style.removeProperty('display');
    });
}

function applyMatchGamePlanSamspillZoneFocusVisualTarget(element, zoneState, showStats) {
    const photo = element.querySelector('.match-game-plan-lineup-photo, .match-bench-photo');
    const overlays = element.querySelector('.match-game-plan-lineup-card-overlays');
    const isBenchStripe = element.classList.contains('match-bench-player')
        && !element.classList.contains('match-game-plan-lineup-card');
    const overlaysDisplayOn = isBenchStripe ? 'flex' : 'block';
    const isOnPitchBench = element.classList.contains('match-bench-player') && element.classList.contains('is-on-pitch');

    if (!zoneState) {
        resetMatchGamePlanSamspillZoneFocusVisualTarget(element);
        return;
    }

    if (zoneState === 'in') {
        if (photo) {
            photo.style.removeProperty('filter');
            photo.querySelectorAll('img, i').forEach(node => {
                node.style.removeProperty('filter');
                node.style.removeProperty('opacity');
            });
        }
        if (overlays) overlays.style.display = showStats ? overlaysDisplayOn : 'none';
        return;
    }

    if (isOnPitchBench) {
        if (photo) {
            photo.style.filter = MATCH_GAME_PLAN_ZONE_DIM_FILTER;
            photo.querySelectorAll('img').forEach(img => {
                img.style.filter = MATCH_GAME_PLAN_ZONE_DIM_FILTER;
            });
            photo.querySelectorAll('i').forEach(icon => {
                icon.style.removeProperty('filter');
                icon.style.removeProperty('opacity');
            });
        }
        if (overlays) overlays.style.display = 'none';
        return;
    }

    if (photo) {
        photo.style.filter = MATCH_GAME_PLAN_ZONE_DIM_FILTER;
        photo.querySelectorAll('img').forEach(img => {
            img.style.filter = MATCH_GAME_PLAN_ZONE_DIM_FILTER;
        });
    }
    if (overlays) overlays.style.display = 'none';
}

function applyMatchGamePlanSamspillZoneFocus(match) {
    const zoneId = match ? getMatchGamePlanSamspillZoneFocus(match) : null;
    const squadSection = document.querySelector('.match-detail-squad-section');
    if (!squadSection) return;

    const overlayState = match ? getMatchGamePlanLineupOverlayState(match) : {};
    const showStats = Boolean(overlayState.bidrag || overlayState.startBenk || overlayState.form);

    squadSection.classList.toggle('is-samspill-zone-focus', Boolean(zoneId));
    if (zoneId) squadSection.dataset.samspillZoneFocus = zoneId;
    else delete squadSection.dataset.samspillZoneFocus;

    const lineupBuilder = squadSection.querySelector('.match-detail-lineup-builder');
    if (lineupBuilder) {
        lineupBuilder.classList.toggle('is-samspill-zone-focus', Boolean(zoneId));
        if (zoneId) lineupBuilder.dataset.samspillZoneFocus = zoneId;
        else delete lineupBuilder.dataset.samspillZoneFocus;
    }

    squadSection.querySelectorAll('.match-detail-lineup-pitch-wrap [data-game-plan-node]').forEach(card => {
        const posId = card.dataset.gamePlanNode;
        const isFilled = card.classList.contains('is-filled');
        const inZone = Boolean(zoneId && isFilled && isMatchGamePlanPitchPositionInSamspillZone(posId, zoneId, match));
        const zoneState = zoneId && isFilled ? (inZone ? 'in' : 'out') : '';
        card.classList.toggle('is-samspill-zone-clear', inZone);
        card.classList.toggle('is-samspill-zone-out', zoneState === 'out');
        if (zoneState) card.dataset.samspillZoneState = zoneState;
        else delete card.dataset.samspillZoneState;
        applyMatchGamePlanSamspillZoneFocusVisualTarget(card, zoneState, showStats);
    });

    squadSection.querySelectorAll('.match-bench-player').forEach(benchPlayer => {
        const player = match ? findBenchPlayerElementMatch(match, benchPlayer) : null;
        const inZone = Boolean(zoneId && player && isMatchGamePlanBenchPlayerInSamspillZone(match, player, zoneId));
        const zoneState = zoneId && player ? (inZone ? 'in' : 'out') : '';
        benchPlayer.classList.toggle('is-samspill-zone-clear', inZone);
        benchPlayer.classList.toggle('is-samspill-zone-out', zoneState === 'out');
        if (zoneState) benchPlayer.dataset.samspillZoneState = zoneState;
        else delete benchPlayer.dataset.samspillZoneState;
        applyMatchGamePlanSamspillZoneFocusVisualTarget(benchPlayer, zoneState, showStats);
    });
}

function ensureMatchGamePlanSamspillAnalysisEventsBound() {
    if (window.matchGamePlanSamspillZoneFocusBound) return;

    window.matchGamePlanSamspillZoneFocusBound = true;
    document.addEventListener('click', (event) => {
        const item = event.target.closest('[data-samspill-zone-id]');
        if (!item || !item.closest('[data-samspill-analysis]')) return;

        const match = (window.activeMatches || []).find(entry => entry.id === window.activeDetailsId);
        if (!match) return;

        setMatchGamePlanSamspillZoneFocus(match, item.dataset.samspillZoneId);
        renderMatchGamePlanSamspillSummary(match);
        requestAnimationFrame(() => applyMatchGamePlanSamspillZoneFocus(match));
    });
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;

        const item = event.target.closest('[data-samspill-zone-id]');
        if (!item || !item.closest('[data-samspill-analysis]')) return;

        event.preventDefault();
        const match = (window.activeMatches || []).find(entry => entry.id === window.activeDetailsId);
        if (!match) return;

        setMatchGamePlanSamspillZoneFocus(match, item.dataset.samspillZoneId);
        renderMatchGamePlanSamspillSummary(match);
        requestAnimationFrame(() => applyMatchGamePlanSamspillZoneFocus(match));
    });
}

function getMatchGamePlanZonePitchPlayers(match, zoneId) {
    const positions = getMatchGamePlanSamspillZonePositions(match)[zoneId] || [];
    const lineup = getMatchGamePlanDraftLineup(match);
    const players = [];
    const seenIds = new Set();

    positions.forEach(posId => {
        const player = lineup[posId];
        if (!player?.id || seenIds.has(player.id)) return;
        seenIds.add(player.id);
        players.push(player);
    });

    return players;
}

function getMatchGamePlanZoneBenchPlayers(match, zoneId) {
    const categories = matchGamePlanSamspillZoneBenchCategories[zoneId] || [];
    const lineup = getMatchGamePlanDraftLineup(match);
    const onPitchIds = new Set(
        Object.values(lineup).filter(Boolean).map(player => player.id).filter(Boolean)
    );

    return getMatchDetailAttendingPlayers(match).filter(player => {
        if (player.id && onPitchIds.has(player.id)) return false;
        const category = getMatchDetailPositionCategory(getMatchSeasonPlayerView(player, match).pos1);
        return category && categories.includes(category);
    });
}

function averagePositiveMetricValues(values) {
    const valid = values.filter(value => value > 0);
    if (!valid.length) return 0;
    return Math.round(valid.reduce((total, value) => total + value, 0) / valid.length);
}

function getMatchGamePlanPlayerDisplayName(player) {
    if (!player) return 'Ukjent';
    if (player.navn) return player.navn;
    if (typeof window.getPlayerNameFromRef === 'function') {
        const ref = player.id || player.ref || '';
        if (ref) {
            const name = window.getPlayerNameFromRef(ref);
            if (name) return name;
        }
    }
    return 'Ukjent';
}

function buildMatchGamePlanPlayerMetricEntries(players, match, getMetric) {
    return players.map(player => ({
        player,
        value: getMetric(player, match)
    }));
}

function getMatchGamePlanBenchSwapInsight(pitchEntries, benchEntries) {
    const pitchValues = pitchEntries.filter(entry => entry.value > 0);
    const benchCandidates = benchEntries.filter(entry => entry.value > 0);
    if (!benchCandidates.length) return null;
    if (!pitchValues.length) return { type: 'minus' };

    const currentSum = pitchValues.reduce((total, entry) => total + entry.value, 0);
    const currentAverage = currentSum / pitchValues.length;
    const worstOnPitch = Math.min(...pitchValues.map(entry => entry.value));
    const improvingBench = benchCandidates
        .filter(entry => entry.value > worstOnPitch)
        .sort((left, right) => (
            right.value - left.value
            || String(left.player?.navn || '').localeCompare(String(right.player?.navn || ''), 'nb')
        ));

    if (!improvingBench.length) return { type: 'minus' };

    const bestBench = improvingBench[0];
    const improvedAverage = (currentSum - worstOnPitch + bestBench.value) / pitchValues.length;
    const delta = Math.round(improvedAverage - currentAverage);
    if (delta <= 0) return { type: 'minus' };

    return {
        type: 'plus',
        delta,
        playerName: getMatchGamePlanPlayerDisplayName(bestBench.player)
    };
}

function buildMatchGamePlanBenchInsightHtml(insight) {
    if (!insight) return '';
    if (insight.type === 'minus') {
        return ' <span class="match-game-plan-samspill-analysis-bench-hint is-minus" title="Spillere fra kamptroppen i kategorien, men ingen som hever snittet">(−)</span>';
    }

    const playerName = escapeMatchHtml(insight.playerName);
    const title = `${insight.playerName} kan heve snittet med ca. ${insight.delta}`;
    return ` <span class="match-game-plan-samspill-analysis-bench-hint is-plus" title="${escapeMatchHtml(title)}">(+${insight.delta})</span> <span class="match-game-plan-samspill-analysis-bench-player">${playerName}</span>`;
}

function getMatchGamePlanSamspillZoneMetrics(match, zoneId) {
    const pitchPlayers = getMatchGamePlanZonePitchPlayers(match, zoneId);
    const benchPlayers = getMatchGamePlanZoneBenchPlayers(match, zoneId);
    const pitchBidragEntries = buildMatchGamePlanPlayerMetricEntries(pitchPlayers, match, getMatchGamePlanPlayerKampbidrag);
    const pitchFormEntries = buildMatchGamePlanPlayerMetricEntries(pitchPlayers, match, getMatchGamePlanPlayerForm);
    const benchBidragEntries = buildMatchGamePlanPlayerMetricEntries(benchPlayers, match, getMatchGamePlanPlayerKampbidrag);
    const benchFormEntries = buildMatchGamePlanPlayerMetricEntries(benchPlayers, match, getMatchGamePlanPlayerForm);
    const bidragAverage = averagePositiveMetricValues(pitchBidragEntries.map(entry => entry.value));
    const formAverage = averagePositiveMetricValues(pitchFormEntries.map(entry => entry.value));

    return {
        hasData: pitchPlayers.length > 0,
        bidragAverage,
        bidragInsight: getMatchGamePlanBenchSwapInsight(pitchBidragEntries, benchBidragEntries),
        formAverage,
        formInsight: getMatchGamePlanBenchSwapInsight(pitchFormEntries, benchFormEntries)
    };
}

function buildMatchGamePlanSamspillAnalysisItemHtml(zone, match) {
    const metrics = getMatchGamePlanSamspillZoneMetrics(match, zone.id);
    const selectedZoneId = getMatchGamePlanSamspillZoneFocus(match);
    const isSelected = selectedZoneId === zone.id;
    const metricsHtml = metrics.hasData
        ? `
            <p class="match-game-plan-samspill-analysis-metrics">
                <span>Bidrag: ${metrics.bidragAverage > 0 ? metrics.bidragAverage : '-'}${buildMatchGamePlanBenchInsightHtml(metrics.bidragInsight)}</span>
                <span class="match-game-plan-samspill-analysis-metrics-sep">·</span>
                <span>Form: ${metrics.formAverage > 0 ? metrics.formAverage : '-'}${buildMatchGamePlanBenchInsightHtml(metrics.formInsight)}</span>
            </p>
        `
        : '';

    return `
        <li
            class="match-game-plan-samspill-analysis-item is-${escapeMatchHtml(zone.status)}${isSelected ? ' is-zone-selected' : ''}"
            data-samspill-zone-id="${escapeMatchHtml(zone.id)}"
            role="button"
            tabindex="0"
            aria-pressed="${isSelected ? 'true' : 'false'}"
            aria-current="${isSelected ? 'true' : 'false'}"
        >
            <div class="match-game-plan-samspill-analysis-row">
                <span class="match-game-plan-samspill-analysis-name">
                    ${escapeMatchHtml(zone.label)}
                    ${isSelected ? '<span class="match-game-plan-samspill-analysis-selected-badge">Valgt</span>' : ''}
                </span>
                <span class="match-game-plan-samspill-analysis-status">${escapeMatchHtml(zone.statusLabel)}</span>
            </div>
            ${metricsHtml}
            <p class="match-game-plan-samspill-analysis-text">${escapeMatchHtml(zone.explanation)}</p>
        </li>
    `;
}

function buildMatchGamePlanSamspillAnalysisGroupHtml(title, zones, match) {
    if (!zones.length) return '';

    return `
        <div class="match-game-plan-samspill-analysis-group">
            <div class="match-game-plan-samspill-analysis-group-title">${escapeMatchHtml(title)}</div>
            <ul class="match-game-plan-samspill-analysis-list">
                ${zones.map(zone => buildMatchGamePlanSamspillAnalysisItemHtml(zone, match)).join('')}
            </ul>
        </div>
    `;
}

function buildMatchGamePlanSamspillTotalsHtml(totals) {
    const lines = totals?.lines || [];
    if (!lines.length) return '';

    return `
        <ul class="match-game-plan-samspill-totals">
            ${lines.map((line) => {
                const showNames = line.id !== 'lag' && line.bestNames;
                const titleText = line.score != null && line.bestScore != null
                    ? (line.id === 'lag'
                        ? `${line.label}: ${line.score} nå, ${line.bestScore} med benk`
                        : `${line.label}: ${line.score} nå, ${line.bestScore} med ${line.bestHint || line.bestNames || 'benk'}`)
                    : '';
                return `
                <li class="match-game-plan-samspill-total is-${escapeMatchHtml(line.tone || 'unknown')}${line.id === 'lag' ? ' is-team' : ''}${showNames ? ' has-bench' : ''}"${
                    titleText ? ` title="${escapeMatchHtml(titleText)}"` : ''
                }>
                    <span class="match-game-plan-samspill-total-label">${escapeMatchHtml(line.label)}</span>
                    <span class="match-game-plan-samspill-total-value">${
                        line.score == null
                            ? '–'
                            : `${escapeMatchHtml(String(line.score))}${
                                line.bestScore != null
                                    ? `<span class="match-game-plan-samspill-total-best">/${escapeMatchHtml(String(line.bestScore))}</span>`
                                    : ''
                            }`
                    }</span>
                    ${showNames
                        ? `<span class="match-game-plan-samspill-total-names">${escapeMatchHtml(line.bestNames)}</span>`
                        : ''}
                </li>
            `;
            }).join('')}
        </ul>
    `;
}

function getMatchGamePlanSamspillSlotQualityCacheKey(player, posId) {
    return `${player?.id || player?.navn || ''}|${posId || ''}`;
}

function getMatchGamePlanSamspillSlotQuality(player, posId, match, qualityCache = null) {
    if (!player || !posId) return null;

    const cacheKey = getMatchGamePlanSamspillSlotQualityCacheKey(player, posId);
    if (qualityCache && Object.prototype.hasOwnProperty.call(qualityCache, cacheKey)) {
        return qualityCache[cacheKey];
    }

    const statsPosId = normalizeMatchGamePlanStatsPositionId(posId);
    const posStat = getPlayerPositionStatForPos(player, statsPosId)
        || (statsPosId !== posId ? getPlayerPositionStatForPos(player, posId) : null);
    const seasonStat = getMatchGamePlanPlayerSeasonStat(player, match);
    const seasonValue = posStat?.matches > 0
        ? Number(computeMatchGamePlanPositionSeason(posStat, seasonStat)) || 0
        : 0;
    const posFormValue = posStat?.entries?.length
        ? Number(computeMatchGamePlanPositionForm(posStat.entries)) || 0
        : 0;

    let quality = null;
    if (seasonValue > 0 && posFormValue > 0) {
        quality = Math.round(seasonValue * 0.65 + posFormValue * 0.35);
    } else if (seasonValue > 0) {
        quality = Math.round(seasonValue);
    } else if (posFormValue > 0) {
        quality = Math.round(posFormValue);
    } else {
        const form = Number(getMatchGamePlanPlayerForm(player, match)) || 0;
        const kamp = Number(getMatchGamePlanPlayerKampbidrag(player, match)) || 0;
        const kampNorm = kamp > 0
            ? Math.max(0, Math.min(100, ((kamp - 5) / 25) * 100))
            : 0;
        if (form > 0 || kampNorm > 0) {
            quality = (form > 0 && kampNorm > 0)
                ? Math.round(form * 0.6 + kampNorm * 0.4)
                : Math.round(form > 0 ? form : kampNorm);
        }
    }

    if (qualityCache) qualityCache[cacheKey] = quality;
    return quality;
}

function isMatchGamePlanSamspillSwapQualityOk(incoming, outgoing, posId, match, qualityCache = null) {
    if (!incoming) return false;
    if (!outgoing) return true;

    const incomingQuality = getMatchGamePlanSamspillSlotQuality(incoming, posId, match, qualityCache);
    const outgoingQuality = getMatchGamePlanSamspillSlotQuality(outgoing, posId, match, qualityCache);

    // Don't replace a known role profile with someone who has no readable quality signal.
    if (incomingQuality == null && outgoingQuality == null) return true;
    if (incomingQuality == null) return false;
    if (outgoingQuality == null) return true;

    // Block only clearly weaker role profiles (e.g. 90 vs 42), not tiny gaps.
    const maxDrop = 12;
    return incomingQuality >= outgoingQuality - maxDrop;
}

function getMatchGamePlanSamspillBriefing(match, options = {}) {
    const lineup = getMatchGamePlanDraftLineup(match);
    const lineZones = getMatchGamePlanSamspillZonePositions(match);
    if (typeof window.buildSamspillBriefing !== 'function') {
        return { isEmpty: true, items: [], totals: { lines: [] } };
    }
    const skipBestSearch = Boolean(options.skipBestSearch);
    const qualityCache = {};
    return window.buildSamspillBriefing(lineup, {
        ...getMatchGamePlanSamspillFilter(match),
        formationId: getMatchGamePlanDraftFormation(match),
        lineZones: {
            forsvar: lineZones.forsvar || [],
            midtbane: lineZones.midtbane || [],
            angrep: lineZones.angrep || []
        },
        // Bench pools only needed for swap search — skip when chips just need line snitt.
        benchByLine: skipBestSearch ? {} : getMatchGamePlanSamspillBenchByLine(match),
        playerFitsSlot: (player, posId) => playerFitsSamspillSlot(player, posId, match),
        skipBestSearch,
        // Single swaps only: double-swap search freezes match open with quality checks.
        maxSwaps: skipBestSearch ? 0 : 1,
        swapQualityOk: skipBestSearch
            ? undefined
            : ((swaps) => (swaps || []).every((swap) => (
                isMatchGamePlanSamspillSwapQualityOk(
                    swap?.player,
                    swap?.outgoing,
                    swap?.posId,
                    match,
                    qualityCache
                )
            )))
    });
}

function buildMatchGamePlanSamspillAnalysisHtml(match) {
    const briefing = getMatchGamePlanSamspillBriefing(match);

    const totalsHtml = buildMatchGamePlanSamspillTotalsHtml(briefing.totals);
    const briefingHtml = briefing.items?.length
        ? `
            <ul class="match-game-plan-samspill-briefing">
                ${briefing.items.map((item) => `
                    <li class="match-game-plan-samspill-briefing-item is-${escapeMatchHtml(item.tone || 'ok')}">
                        <span class="match-game-plan-samspill-briefing-prefix">${escapeMatchHtml(item.prefix)}</span>
                        <span class="match-game-plan-samspill-briefing-text">${escapeMatchHtml(item.text)}</span>
                    </li>
                `).join('')}
            </ul>
        `
        : `
            <p class="match-game-plan-samspill-analysis-empty">
                Plasser spillere i 11eren for å se hvilke par som er etablert, nye eller ikke satt ennå.
            </p>
        `;

    return `${totalsHtml}${briefingHtml}`;
}

function renderMatchGamePlanSamspillSummary(_match) {
    // Pitch chips replaced the under-pitch analysis box.
    removeMatchGamePlanSamspillPanelsDom();
}

window.openSamspillInfoModal = function() {
    const modal = document.getElementById('samspill-info-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
};

window.closeSamspillInfoModal = function() {
    const modal = document.getElementById('samspill-info-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
};

function buildMatchGamePlanStarterFooterHtml(match) {
    return `
        <div class="match-game-plan-lineup-footer">
            <p class="match-inline-status match-game-plan-lineup-save-state" data-lineup-save-state aria-live="polite" hidden></p>
        </div>
    `;
}

function buildMatchGamePlanStarter11Html(match, extraClass = '') {
    const isCompact = extraClass.includes('match-detail-lineup-pitch-wrap');
    if (isCompact) {
        const formation = matchGamePlanFormations[getMatchGamePlanDraftFormation(match)] || matchGamePlanFormations['4-2-4'];
        const pitchHtml = buildMatchGamePlanPitchHtml({
            ariaLabel: '11er bane',
            extraClass: `${extraClass} match-game-plan-starter11-wrap`,
            childrenHtml: `
                <svg class="match-game-plan-chemistry-lines" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>
                ${buildMatchGamePlanPitchXiTotalsHtml(match)}
                ${buildMatchGamePlanPitchSamspillZoneTotalsPlaceholderHtml()}
                ${Object.entries(formation.positions).map(([posId, coords]) => `
                    ${buildMatchGamePlanStarterCardNodeHtml(match, posId, coords)}
                `).join('')}
            `
        });

        return `
            <div class="${getMatchGamePlanLineupBuilderClass(match)}">
                ${buildMatchGamePlanLineupToolbarHtml(match)}
                ${pitchHtml}
                ${buildMatchGamePlanStarterFooterHtml(match)}
            </div>
        `;
    }

    return buildMatchGamePlanPitchHtml({
        ariaLabel: '11er bane',
        extraClass,
        childrenHtml: Object.entries(matchGamePlanStarterPositions).map(([posId, coords]) => `
            ${buildMatchGamePlanNodeHtml(match, posId, coords)}
        `).join('')
    });
}

function buildMatchGamePlanDiagramNodeContentHtml(value, options = {}) {
    const filled = Boolean(options.filled);
    const photoUrl = String(options.photoUrl || '').trim();
    const initials = String(options.initials || '').trim();

    if (!filled) {
        return `<span class="match-game-plan-diagram-node-value">${escapeMatchHtml(value)}</span>`;
    }

    const faceHtml = photoUrl
        ? `<img class="match-game-plan-diagram-node-photo" src="${escapeMatchHtml(photoUrl)}" alt="" loading="lazy" decoding="async">`
        : `<span class="match-game-plan-diagram-node-initials">${escapeMatchHtml(initials || String(value))}</span>`;

    return `
        ${faceHtml}
        <span class="match-game-plan-diagram-node-slot" aria-hidden="true">${escapeMatchHtml(value)}</span>
    `;
}

function buildMatchGamePlanDiagramNodeHtml(value, coords, planLabel = 'OffC', options = {}) {
    const tone = coords?.tone || 'neutral';
    const filled = Boolean(options.filled);
    const active = Boolean(options.active);
    const playerName = String(options.playerName || '').trim();
    const planId = options.planId || (planLabel === 'DefC' ? 'defc' : 'offc');
    const matchId = options.matchId || '';
    const className = [
        'match-game-plan-diagram-node',
        `is-${tone}`,
        filled ? 'is-filled' : 'is-empty',
        active ? 'is-active' : '',
        filled && options.photoUrl ? 'has-photo' : ''
    ].filter(Boolean).join(' ');
    const ariaLabel = playerName
        ? `${planLabel} ${value}: ${playerName}`
        : `Velg spiller for ${planLabel} ${value}`;
    const title = playerName || `${planLabel} ${value}`;
    const contentHtml = buildMatchGamePlanDiagramNodeContentHtml(value, options);

    if (!matchId) {
        return `
            <span
                class="${className}"
                style="top: ${coords.top}; left: ${coords.left};"
                aria-label="${escapeMatchHtml(planLabel)} ${escapeMatchHtml(value)}"
            >${contentHtml}</span>
        `;
    }

    return `
        <button
            type="button"
            class="${className}"
            style="top: ${coords.top}; left: ${coords.left};"
            data-setpiece-node="${escapeMatchHtml(value)}"
            data-setpiece-plan="${escapeMatchHtml(planId)}"
            aria-label="${escapeMatchHtml(ariaLabel)}"
            title="${escapeMatchHtml(title)}"
            onclick="event.preventDefault(); event.stopPropagation(); window.openMatchGamePlanSetPiecePlayerSelect('${escapeMatchJsString(matchId)}', '${escapeMatchJsString(planId)}', '${escapeMatchJsString(value)}')"
        >${contentHtml}</button>
    `;
}

window.setMatchGamePlanSetPieceActiveSlot = function(planId, slot) {
    const page = document.querySelector(`[data-game-plan-page="${planId}"]`);
    if (!page) return;

    const slotId = String(slot || '');
    page.querySelectorAll('[data-setpiece-node]').forEach(node => {
        node.classList.toggle('is-active', String(node.dataset.setpieceNode || '') === slotId);
    });
    page.querySelectorAll('[data-setpiece-slot]').forEach(row => {
        const isActive = String(row.dataset.setpieceSlot || '') === slotId;
        row.classList.toggle('is-active', isActive);
        if (isActive) {
            // Keep scroll inside this page — avoid shifting the horizontal kampplan pager.
            row.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        }
    });
};

window.clearMatchGamePlanSetPieceActiveSlot = function(planId = '') {
    const root = planId
        ? document.querySelector(`[data-game-plan-page="${planId}"]`)
        : document.querySelector('.match-game-plan-panel');
    if (!root) return;
    root.querySelectorAll('[data-setpiece-node].is-active, [data-setpiece-slot].is-active')
        .forEach(el => el.classList.remove('is-active'));
};

function buildMatchGamePlanBallMarkerHtml(coords, planLabel = 'DefC') {
    return `
        <span
            class="match-game-plan-ball-marker"
            style="top: ${coords.top}; left: ${coords.left};"
            aria-label="${escapeMatchHtml(planLabel)} ball"
        >
            <i class="fa-regular fa-futbol" aria-hidden="true"></i>
        </span>
    `;
}

function getMatchGamePlanStarterPlayerValue(player) {
    return player?.id || player?.navn || '';
}

function matchGamePlanPlayerValuesMatch(left, right) {
    if (!left || !right) return false;
    if (String(left) === String(right)) return true;
    const leftPlayer = typeof window.findPlayerByRef === 'function' ? window.findPlayerByRef(left) : null;
    const rightPlayer = typeof window.findPlayerByRef === 'function' ? window.findPlayerByRef(right) : null;
    if (leftPlayer && rightPlayer) return matchGamePlanSamePlayer(leftPlayer, rightPlayer);
    if (leftPlayer && typeof window.playerRefMatches === 'function') {
        return window.playerRefMatches(right, leftPlayer);
    }
    if (rightPlayer && typeof window.playerRefMatches === 'function') {
        return window.playerRefMatches(left, rightPlayer);
    }
    return false;
}

function findMatchGamePlanStarterPlayerByValue(starterPlayers, value) {
    if (!value) return null;
    const exact = starterPlayers.find(({ player }) => getMatchGamePlanStarterPlayerValue(player) === value)?.player;
    if (exact) return exact;
    return starterPlayers.find(({ player }) => (
        typeof window.playerRefMatches === 'function' && window.playerRefMatches(value, player)
    ))?.player || null;
}

function resolveMatchGamePlanAssignedPlayer(match, storedValue, starterPlayers = null) {
    const value = String(storedValue || '').trim();
    if (!value) return null;
    const starters = starterPlayers || getMatchGamePlanSetPieceStarterPlayers(match);
    const fromStarters = findMatchGamePlanStarterPlayerByValue(starters, value);
    if (fromStarters) return fromStarters;
    return resolveMatchPrintPlayer(match, value);
}

function buildMatchGamePlanRoleSlotAvatarHtml(player) {
    const photoUrl = player ? getMatchGamePlanPlayerPhotoUrl(player) : '';
    if (photoUrl) {
        return `
            <span class="match-game-plan-role-avatar is-photo" data-role-avatar aria-hidden="true">
                <img src="${escapeMatchHtml(photoUrl)}" alt="" loading="lazy" decoding="async">
            </span>
        `;
    }

    return `
        <span class="match-game-plan-role-avatar is-empty" data-role-avatar aria-hidden="true">
            <i class="fa-solid fa-user" aria-hidden="true"></i>
        </span>
    `;
}

function getMatchGamePlanSetPieceStarterPlayers(match) {
    let formationId = getMatchGamePlanDraftFormation(match);
    let lineup = getMatchGamePlanDraftLineup(match);
    let starters = getMatchGamePlanFormationPositionIds(formationId)
        .map(posId => ({ posId, player: lineup[posId] }))
        .filter(item => item.player);

    // Untouched empty draft can lag behind a synced saved lineup on another device.
    if (!starters.length && !window.matchGamePlanDrafts?.[match?.id]?.touched) {
        formationId = getMatchGamePlanFormation(match);
        lineup = getMatchGamePlanLineup(match);
        starters = getMatchGamePlanFormationPositionIds(formationId)
            .map(posId => ({ posId, player: lineup[posId] }))
            .filter(item => item.player);
    }

    return starters;
}

function getMatchGamePlanSetPiecePlanLabel(planId) {
    if (planId === 'defc') return 'DefC';
    if (planId === 'roller') return 'Roller';
    return 'OffC';
}

function getMatchGamePlanSetPieceSlotLabel(planId, slot) {
    return planId === 'roller' ? getMatchGamePlanRoleLabel(slot) : String(slot || '');
}

function getMatchGamePlanSetPieceAssignedSlots(match, planId, playerValue, exceptSlot = '') {
    if (!playerValue) return [];
    const assignments = getMatchGamePlanSetPieceAssignments(match, planId);
    return Object.entries(assignments)
        .filter(([slot, value]) => (
            slot !== exceptSlot && matchGamePlanPlayerValuesMatch(value, playerValue)
        ))
        .map(([slot]) => slot);
}

function getMatchGamePlanSetPieceAssignedSlot(match, planId, playerValue, exceptSlot = '') {
    return getMatchGamePlanSetPieceAssignedSlots(match, planId, playerValue, exceptSlot)[0] || '';
}

function buildMatchGamePlanOffCSelectHtml(match, slot, starterPlayers, planId = 'offc') {
    const assignments = getMatchGamePlanSetPieceAssignments(match, planId);
    const storedSelectedValue = String(assignments[slot] || '').trim();
    const selectedPlayer = resolveMatchGamePlanAssignedPlayer(match, storedSelectedValue, starterPlayers);
    const planLabel = getMatchGamePlanSetPiecePlanLabel(planId);
    const slotLabel = getMatchGamePlanSetPieceSlotLabel(planId, slot);
    const displayName = selectedPlayer
        ? getMatchGamePlanPlayerShortName(selectedPlayer)
        : (storedSelectedValue
            ? (typeof window.getPlayerNameFromRef === 'function'
                ? window.getPlayerNameFromRef(storedSelectedValue)
                : storedSelectedValue)
            : 'Velg spiller');
    const title = planId === 'roller' ? `${slot}: ${slotLabel}` : `${planLabel} ${slot}`;
    const fieldClass = [
        'match-game-plan-offc-select-field',
        'has-role-avatar',
        'is-pick-trigger',
        storedSelectedValue ? 'is-filled' : 'is-empty'
    ].join(' ');

    return `
        <button
            type="button"
            class="${fieldClass}"
            data-setpiece-slot="${escapeMatchHtml(slot)}"
            data-setpiece-plan="${escapeMatchHtml(planId)}"
            aria-label="Velg spiller for ${escapeMatchHtml(planLabel)} ${escapeMatchHtml(slotLabel)}"
            title="${escapeMatchHtml(title)}"
            onclick="window.openMatchGamePlanSetPiecePlayerSelect('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(planId)}', '${escapeMatchJsString(slot)}')"
        >
            <span class="match-game-plan-offc-select-number">${escapeMatchHtml(slotLabel)}</span>
            ${buildMatchGamePlanRoleSlotAvatarHtml(selectedPlayer)}
            <span class="match-game-plan-offc-pick-label ${storedSelectedValue ? '' : 'is-empty'}">${escapeMatchHtml(displayName)}</span>
        </button>
    `;
}

function buildMatchGamePlanBenchSaveButtonHtml(match) {
    const hasUnsavedBenchChanges = window.dirtyMatchGamePlanBenchMatchIds?.has(match.id) || false;
    const saveLabel = hasUnsavedBenchChanges ? 'Ulagret' : 'Lagret';
    const saveTitle = hasUnsavedBenchChanges
        ? 'Ulagrede endringer i bytter — trykk for å lagre'
        : 'Bytter lagret';
    return `
        <button
            type="button"
            class="training-session-attendance-add-btn match-game-plan-bench-save-btn ${hasUnsavedBenchChanges ? 'is-dirty' : ''}"
            data-bench-save-match-id="${escapeMatchHtml(match.id)}"
            onclick="event.preventDefault(); event.stopPropagation(); window.saveMatchGamePlanBenchPlan('${escapeMatchJsString(match.id)}')"
            title="${escapeMatchHtml(saveTitle)}"
            aria-label="${escapeMatchHtml(saveTitle)}"
        >
            <i class="fa-solid ${hasUnsavedBenchChanges ? 'fa-floppy-disk' : 'fa-check'}" aria-hidden="true"></i>
            <span class="match-game-plan-bench-save-label">${escapeMatchHtml(saveLabel)}</span>
        </button>
    `;
}

function buildMatchGamePlanSetPiecePitchHeadingHtml(planId) {
    const heading = planId === 'offc'
        ? 'Offensiv corner'
        : planId === 'defc'
            ? 'Defensiv corner'
            : planId === 'roller'
                ? 'Roller'
                : '';
    if (!heading) return '';
    const icon = planId === 'roller' ? 'fa-user-tag' : 'fa-flag-checkered';
    return `
        <h3 class="match-game-plan-setpiece-heading is-on-pitch">
            <i class="fa-solid ${icon}" aria-hidden="true"></i>
            <span>${escapeMatchHtml(heading)}</span>
        </h3>
    `;
}

function buildMatchGamePlanOffCControlsHtml(match, planId = 'offc', options = {}) {
    const starterPlayers = getMatchGamePlanSetPieceStarterPlayers(match);
    const slots = options.slots || ['1', '6', '2', '7', '3', '8', '4', '9', '5', '10'];
    const planLabel = getMatchGamePlanSetPiecePlanLabel(planId);
    const extraClass = options.className ? ` ${options.className}` : '';
    const heading = options.hideHeading
        ? ''
        : (planId === 'offc'
            ? 'Offensiv corner'
            : planId === 'defc'
                ? 'Defensiv corner'
                : planId === 'roller'
                    ? 'Roller'
                    : '');
    const headingIcon = planId === 'roller' ? 'fa-user-tag' : 'fa-flag-checkered';

    return `
        <div class="match-game-plan-offc-controls${extraClass}" aria-label="${escapeMatchHtml(planLabel)} spillervalg">
            ${heading ? `
                <h3 class="match-game-plan-setpiece-heading">
                    <i class="fa-solid ${headingIcon}" aria-hidden="true"></i>
                    <span>${escapeMatchHtml(heading)}</span>
                </h3>
            ` : ''}
            ${slots.map(slot => buildMatchGamePlanOffCSelectHtml(match, slot, starterPlayers, planId)).join('')}
        </div>
    `;
}

function getMatchGamePlanBenchPlayers(match) {
    const lineup = getMatchGamePlanDraftLineup(match);
    return getMatchGamePlanSelectablePlayers(match)
        .filter(player => !Object.values(lineup).some(lineupPlayer => matchGamePlanSamePlayer(lineupPlayer, player)))
        .sort((a, b) => {
            const jerseyA = matchSeasonJerseySort(a, match);
            const jerseyB = matchSeasonJerseySort(b, match);
            return jerseyA - jerseyB || a.navn.localeCompare(b.navn);
        });
}

function buildMatchGamePlanBenchPlanHtml(match) {
    const benchPlayers = getMatchGamePlanBenchPlayers(match);

    if (!benchPlayers.length) {
        return `
            <div class="match-game-plan-bench-panel" aria-label="Planlagt innbytte">
                <div class="match-game-plan-bench-empty">
                    <i class="fa-solid fa-users-slash" aria-hidden="true"></i>
                    <span>Ingen innbyttere å planlegge – alle møtt opp er i 11eren.</span>
                </div>
            </div>
        `;
    }

    const benchItems = benchPlayers
        .map(player => {
            const playerKey = getMatchGamePlanStarterPlayerValue(player);
            const assignment = getMatchGamePlanBenchAssignment(match, playerKey);
            return {
                player,
                playerKey,
                assignment,
                minuteValue: Number(assignment.minute) || 999,
                isComplete: Boolean(assignment.minute && assignment.position),
                isPartial: Boolean((assignment.minute || assignment.position)
                    && !(assignment.minute && assignment.position))
            };
        })
        .sort((a, b) => {
            if (a.assignment.minute && !b.assignment.minute) return -1;
            if (!a.assignment.minute && b.assignment.minute) return 1;
            if (a.minuteValue !== b.minuteValue) return a.minuteValue - b.minuteValue;

            const jerseyA = matchSeasonJerseySort(a.player, match);
            const jerseyB = matchSeasonJerseySort(b.player, match);
            return jerseyA - jerseyB || a.player.navn.localeCompare(b.player.navn);
        });
    return `
        <div class="match-game-plan-bench-panel" aria-label="Planlagt innbytte">
            <div class="match-game-plan-bench-list">
                ${benchItems.map(({ player, playerKey, assignment, isComplete, isPartial }) => {
                    const jerseySort = matchSeasonJerseySort(player, match);
                    const isPlanned = Boolean(assignment.minute || assignment.position);
                    const rowClass = [
                        'match-game-plan-offc-select-field',
                        'has-role-avatar',
                        'match-game-plan-bench-row',
                        isComplete ? 'is-complete' : '',
                        isPartial ? 'is-partial' : '',
                        isPlanned ? 'is-planned' : ''
                    ].filter(Boolean).join(' ');
                    return `
                        <div
                            class="${rowClass}"
                            data-bench-player-ref="${escapeMatchHtml(playerKey)}"
                            data-bench-minute="${escapeMatchHtml(assignment.minute || '')}"
                            data-bench-position="${escapeMatchHtml(assignment.position || '')}"
                            data-bench-jersey-sort="${jerseySort}"
                            data-bench-name-sort="${escapeMatchHtml(player.navn)}"
                        >
                            ${buildMatchGamePlanRoleSlotAvatarHtml(player)}
                            <span class="match-game-plan-bench-name">${escapeMatchHtml(getMatchGamePlanPlayerShortName(player))}</span>
                            <span class="match-game-plan-bench-select-wrap">
                                <select
                                    class="match-game-plan-offc-select match-game-plan-bench-select ${assignment.minute ? '' : 'is-empty'}"
                                    aria-label="Planlagt innbyttetid for ${escapeMatchHtml(player.navn)}"
                                    title="Når spilleren er tenkt inn"
                                    onchange="this.classList.toggle('is-empty', !this.value); window.updateMatchGamePlanBenchMinute('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(playerKey)}', this.value)"
                                >
                                    <option value="">TID</option>
                                    ${matchGamePlanBenchMinutes.map(minute => `<option value="${minute}" ${assignment.minute === minute ? 'selected' : ''}>${minute}'</option>`).join('')}
                                </select>
                            </span>
                            <span class="match-game-plan-bench-select-wrap">
                                <select
                                    class="match-game-plan-offc-select match-game-plan-bench-select ${assignment.position ? '' : 'is-empty'}"
                                    aria-label="Planlagt posisjon for ${escapeMatchHtml(player.navn)}"
                                    title="Planlagt posisjon ved innbytte"
                                    onchange="this.classList.toggle('is-empty', !this.value); window.updateMatchGamePlanBenchPosition('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(playerKey)}', this.value)"
                                >
                                    <option value="">POS</option>
                                    ${buildMatchGamePlanBenchPositionOptionsHtml(match, assignment.position)}
                                </select>
                            </span>
                            <button
                                type="button"
                                class="bsk-btn bsk-btn-icon bsk-btn-ghost match-game-plan-bench-clear-btn"
                                onclick="window.clearMatchGamePlanBenchAssignment('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(playerKey)}')"
                                title="Nullstill planlagt innbytte for ${escapeMatchHtml(player.navn)}"
                                aria-label="Nullstill planlagt innbytte for ${escapeMatchHtml(player.navn)}"
                                ${isPlanned ? '' : 'disabled'}
                            >
                                <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
                            </button>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

function sortMatchGamePlanBenchRows(list) {
    if (!list) return;

    [...list.querySelectorAll('.match-game-plan-bench-row')]
        .sort((a, b) => {
            const aHasMinute = Boolean(a.dataset.benchMinute);
            const bHasMinute = Boolean(b.dataset.benchMinute);
            if (aHasMinute && !bHasMinute) return -1;
            if (!aHasMinute && bHasMinute) return 1;

            const minuteA = Number(a.dataset.benchMinute) || 999;
            const minuteB = Number(b.dataset.benchMinute) || 999;
            if (minuteA !== minuteB) return minuteA - minuteB;

            const jerseyA = Number(a.dataset.benchJerseySort) || 999;
            const jerseyB = Number(b.dataset.benchJerseySort) || 999;
            return jerseyA - jerseyB || String(a.dataset.benchNameSort || '').localeCompare(String(b.dataset.benchNameSort || ''));
        })
        .forEach(row => list.appendChild(row));
}

function getMatchGamePlanBenchSaveButton(matchId) {
    return [...document.querySelectorAll('[data-bench-save-match-id]')]
        .find(button => button.dataset.benchSaveMatchId === matchId);
}

function setMatchGamePlanBenchDirty(matchId, isDirty = true) {
    window.dirtyMatchGamePlanBenchMatchIds = window.dirtyMatchGamePlanBenchMatchIds || new Set();
    if (isDirty) {
        window.dirtyMatchGamePlanBenchMatchIds.add(matchId);
    } else {
        window.dirtyMatchGamePlanBenchMatchIds.delete(matchId);
    }
    updateMatchGamePlanBenchSaveState(matchId);
}

function updateMatchGamePlanBenchSaveState(matchId) {
    const isDirty = window.dirtyMatchGamePlanBenchMatchIds?.has(matchId) || false;
    const saveButton = getMatchGamePlanBenchSaveButton(matchId);
    if (!saveButton) return;

    if (saveButton._savedTimer) {
        clearTimeout(saveButton._savedTimer);
        saveButton._savedTimer = null;
    }

    saveButton.disabled = false;
    saveButton.classList.toggle('is-dirty', isDirty);
    saveButton.classList.remove('is-saving', 'is-saved');
    const icon = saveButton.querySelector('i');
    const label = saveButton.querySelector('.match-game-plan-bench-save-label') || saveButton.querySelector('span');
    if (icon) icon.className = isDirty ? 'fa-solid fa-floppy-disk' : 'fa-solid fa-check';
    if (label) label.textContent = isDirty ? 'Ulagret' : 'Lagret';
    saveButton.title = isDirty
        ? 'Ulagrede endringer i bytter — trykk for å lagre'
        : 'Bytter lagret';
    saveButton.setAttribute(
        'aria-label',
        isDirty ? 'Ulagrede endringer i bytter — trykk for å lagre' : 'Bytter lagret'
    );
}

function showMatchGamePlanBenchSavedConfirmation(matchId) {
    const saveButton = getMatchGamePlanBenchSaveButton(matchId);
    if (!saveButton) return;

    if (saveButton._savedTimer) {
        clearTimeout(saveButton._savedTimer);
        saveButton._savedTimer = null;
    }

    const icon = saveButton.querySelector('i');
    const label = saveButton.querySelector('.match-game-plan-bench-save-label') || saveButton.querySelector('span');
    saveButton.disabled = false;
    saveButton.classList.remove('is-dirty', 'is-saving');
    saveButton.classList.add('is-saved');
    if (icon) icon.className = 'fa-solid fa-check';
    if (label) label.textContent = 'Lagret';
    saveButton.title = 'Bytter lagret';
    saveButton.setAttribute('aria-label', 'Bytter lagret');

    saveButton._savedTimer = setTimeout(() => {
        saveButton._savedTimer = null;
        if (!saveButton.isConnected) return;
        saveButton.classList.remove('is-saved');
        updateMatchGamePlanBenchSaveState(matchId);
    }, 2200);
}

window.syncMatchGamePlanBenchPanel = function(match) {
    const page = document.querySelector('[data-game-plan-page="bench"]');
    const panel = page?.querySelector('.match-game-plan-bench-panel');
    const list = panel?.querySelector('.match-game-plan-bench-list');
    if (!panel || !list || !match) return;

    const scrollTop = panel.scrollTop;
    const benchItems = getMatchGamePlanBenchPlayers(match).map(player => {
        const playerKey = getMatchGamePlanStarterPlayerValue(player);
        const assignment = getMatchGamePlanBenchAssignment(match, playerKey);
        return {
            playerKey,
            assignment,
            isComplete: Boolean(assignment.minute && assignment.position)
        };
    });

    benchItems.forEach(({ playerKey, assignment, isComplete }) => {
        const row = [...list.querySelectorAll('.match-game-plan-bench-row')]
            .find(item => item.dataset.benchPlayerRef === playerKey);
        if (!row) return;

        const isPlanned = Boolean(assignment.minute || assignment.position);
        const isPartial = Boolean(isPlanned && !isComplete);
        const clearButton = row.querySelector('.match-game-plan-bench-clear-btn');
        row.dataset.benchMinute = assignment.minute || '';
        row.dataset.benchPosition = assignment.position || '';
        row.classList.toggle('is-complete', isComplete);
        row.classList.toggle('is-partial', isPartial);
        row.classList.toggle('is-planned', isPlanned);

        if (clearButton) {
            clearButton.disabled = !isPlanned;
        }

        const selects = row.querySelectorAll('.match-game-plan-bench-select');
        if (selects[0]) {
            selects[0].value = assignment.minute || '';
            selects[0].classList.toggle('is-empty', !assignment.minute);
        }
        if (selects[1]) {
            selects[1].value = assignment.position || '';
            selects[1].classList.toggle('is-empty', !assignment.position);
        }
    });

    sortMatchGamePlanBenchRows(list);
    updateMatchGamePlanBenchSaveState(match.id);
    panel.scrollTop = scrollTop;
    requestAnimationFrame(() => {
        panel.scrollTop = scrollTop;
    });
};

function buildMatchGamePlanPitchLinesHtml() {
    return `
        <div class="match-game-plan-pitch-halfway"></div>
        <div class="match-game-plan-pitch-center-circle"></div>
        <div class="match-game-plan-pitch-box match-game-plan-pitch-box-bottom" aria-hidden="true" title="16 m"></div>
        <div class="match-game-plan-pitch-box-5m match-game-plan-pitch-box-5m-bottom" aria-hidden="true" title="5 m"></div>
        <div class="match-game-plan-pitch-arc match-game-plan-pitch-arc-bottom" aria-hidden="true" title="16 m-bue"></div>
        <div class="match-game-plan-pitch-spot match-game-plan-pitch-spot-bottom" aria-hidden="true" title="Straffemerke"></div>
        <div class="match-game-plan-pitch-goal match-game-plan-pitch-goal-bottom"></div>
        <div class="match-game-plan-pitch-box match-game-plan-pitch-box-top" aria-hidden="true" title="16 m"></div>
        <div class="match-game-plan-pitch-box-5m match-game-plan-pitch-box-5m-top" aria-hidden="true" title="5 m"></div>
        <div class="match-game-plan-pitch-arc match-game-plan-pitch-arc-top" aria-hidden="true" title="16 m-bue"></div>
        <div class="match-game-plan-pitch-spot match-game-plan-pitch-spot-top" aria-hidden="true" title="Straffemerke"></div>
        <div class="match-game-plan-pitch-goal match-game-plan-pitch-goal-top"></div>
    `;
}

function buildMatchGamePlanPitchHtml({ ariaLabel, childrenHtml = '', extraClass = '' }) {
    const className = ['match-game-plan-pitch-wrap', extraClass].filter(Boolean).join(' ');
    return `
        <div class="${className}">
            <div class="tactical-pitch match-game-plan-pitch" aria-label="${escapeMatchHtml(ariaLabel)}">
                ${buildMatchGamePlanPitchLinesHtml()}
                ${childrenHtml}
            </div>
        </div>
    `;
}

function buildMatchGamePlanSetPieceNodesHtml(match, planId) {
    const positions = planId === 'defc' ? matchGamePlanDefCPositions : matchGamePlanOffCPositions;
    const planLabel = getMatchGamePlanSetPiecePlanLabel(planId);
    const starterPlayers = getMatchGamePlanSetPieceStarterPlayers(match);
    const assignments = getMatchGamePlanSetPieceAssignments(match, planId);

    return Object.entries(positions).map(([value, coords]) => {
        const selectedValue = String(assignments[value] || '').trim();
        const selectedPlayer = resolveMatchGamePlanAssignedPlayer(match, selectedValue, starterPlayers);
        return buildMatchGamePlanDiagramNodeHtml(value, coords, planLabel, {
            matchId: match.id,
            planId,
            filled: Boolean(selectedValue),
            playerName: selectedPlayer
                ? getMatchGamePlanPlayerShortName(selectedPlayer)
                : (selectedValue && typeof window.getPlayerNameFromRef === 'function'
                    ? window.getPlayerNameFromRef(selectedValue)
                    : ''),
            initials: selectedPlayer ? getMatchGamePlanPlayerInitials(selectedPlayer) : '',
            photoUrl: selectedPlayer ? getMatchGamePlanPlayerPhotoUrl(selectedPlayer) : ''
        });
    }).join('');
}

function buildMatchGamePlanOffCHtml(match) {
    return `
        <div class="match-game-plan-setpiece-layout">
            ${buildMatchGamePlanPitchHtml({
                ariaLabel: 'OffC bane',
                extraClass: 'match-game-plan-setpiece-pitch',
                childrenHtml: buildMatchGamePlanSetPieceNodesHtml(match, 'offc')
                    + buildMatchGamePlanSetPiecePitchHeadingHtml('offc')
            })}
            ${buildMatchGamePlanOffCControlsHtml(match, 'offc', { hideHeading: true })}
        </div>
    `;
}

function buildMatchGamePlanDefCHtml(match) {
    return `
        <div class="match-game-plan-setpiece-layout">
            ${buildMatchGamePlanPitchHtml({
                ariaLabel: 'DefC bane',
                extraClass: 'match-game-plan-setpiece-pitch',
                childrenHtml: buildMatchGamePlanSetPieceNodesHtml(match, 'defc')
                    + buildMatchGamePlanBallMarkerHtml({ top: '6%', left: '94%' }, 'DefC')
                    + buildMatchGamePlanSetPiecePitchHeadingHtml('defc')
            })}
            ${buildMatchGamePlanOffCControlsHtml(match, 'defc', { hideHeading: true })}
        </div>
    `;
}

function buildMatchGamePlanRolesHtml(match) {
    // Keep pickers outside the pitch (same as OffC/DefC). Overlaying 8 role rows
    // inside overflow:hidden clipped Kaptein and other top slots while the badge still counted them.
    return `
        <div class="match-game-plan-setpiece-layout match-game-plan-roles-layout">
            ${buildMatchGamePlanPitchHtml({
                ariaLabel: 'Roller bane',
                extraClass: 'match-game-plan-setpiece-pitch match-game-plan-roles-pitch',
                childrenHtml: buildMatchGamePlanRolesPitchSummaryHtml(match)
                    + buildMatchGamePlanSetPiecePitchHeadingHtml('roller')
            })}
            ${buildMatchGamePlanOffCControlsHtml(match, 'roller', {
                slots: matchGamePlanRoleSlots,
                className: 'match-game-plan-role-controls',
                hideHeading: true
            })}
        </div>
    `;
}

function buildMatchGamePlanRolesPitchSummaryHtml(match) {
    const assignments = getMatchGamePlanSetPieceAssignments(match, 'roller');
    const starterPlayers = getMatchGamePlanSetPieceStarterPlayers(match);
    const filled = matchGamePlanRoleSlots
        .map((slot) => {
            const stored = String(assignments[slot] || '').trim();
            if (!stored) return null;
            const player = resolveMatchGamePlanAssignedPlayer(match, stored, starterPlayers);
            const name = player
                ? getMatchGamePlanPlayerShortName(player)
                : (typeof window.getPlayerNameFromRef === 'function'
                    ? window.getPlayerNameFromRef(stored)
                    : stored);
            return `
                <span class="match-game-plan-roles-chip">
                    <strong>${escapeMatchHtml(getMatchGamePlanRoleLabel(slot))}</strong>
                    <span>${escapeMatchHtml(name || '—')}</span>
                </span>
            `;
        })
        .filter(Boolean);

    if (!filled.length) {
        return `
            <div class="match-game-plan-roles-empty" aria-hidden="true">
                <span>Velg roller under</span>
            </div>
        `;
    }

    return `
        <div class="match-game-plan-roles-summary" aria-hidden="true">
            ${filled.join('')}
        </div>
    `;
}

function buildMatchGamePlanBenchHtml(match) {
    // List-only: pitch chips duplicated the same plan and added noise.
    return `
        <div class="match-game-plan-bench-layout">
            <div class="match-game-plan-bench-toolbar">
                <h3 class="match-game-plan-bench-toolbar-heading match-bench-group-title stats-kamp-summary-metric-heading">
                    <span class="match-bench-group-title-label">Planlagte bytter</span>
                    <span class="match-game-plan-bench-toolbar-rule" aria-hidden="true"></span>
                    ${buildMatchGamePlanBenchSaveButtonHtml(match)}
                </h3>
            </div>
            ${buildMatchGamePlanBenchPlanHtml(match)}
        </div>
    `;
}

function getMatchGamePlanNotesText(match) {
    if (typeof match?.kampplanNotes === 'string') return match.kampplanNotes;
    if (typeof match?.notes?.kampplan === 'string') return match.notes.kampplan;
    return '';
}
window.getMatchGamePlanNotesText = getMatchGamePlanNotesText;

function normalizeKampplanTemplate(raw, fallbackId = '') {
    const title = String(raw?.title || '').trim();
    const text = String(raw?.text ?? raw?.notes ?? '').trim();
    if (!title && !text) return null;

    return {
        id: String(raw?.id || fallbackId || '').trim() || crypto.randomUUID(),
        title: title || 'Kampplan',
        text,
        updatedAt: raw?.updatedAt || ''
    };
}

function getMatchGamePlanTemplateLibrary() {
    const team = typeof window.getPrimaryTeam === 'function' ? window.getPrimaryTeam() : null;
    const fromTeam = Array.isArray(team?.kampplanTemplates) ? team.kampplanTemplates : [];
    const items = new Map();

    fromTeam.forEach(raw => {
        const item = normalizeKampplanTemplate(raw);
        if (item) items.set(item.id, item);
    });

    return [...items.values()].sort((a, b) => a.title.localeCompare(b.title, 'no'));
}

function getMatchGamePlanTemplateById(templateId) {
    if (!templateId) return null;
    return getMatchGamePlanTemplateLibrary().find(item => item.id === templateId) || null;
}

function getMatchGamePlanSelectedTemplateId(match) {
    const templateId = String(match?.kampplanTemplateId || '').trim();
    if (templateId && getMatchGamePlanTemplateById(templateId)) return templateId;
    return '';
}

function getMatchGamePlanSelectedTemplateTitle(match) {
    const selected = getMatchGamePlanTemplateById(getMatchGamePlanSelectedTemplateId(match));
    return selected?.title || '';
}
window.getMatchGamePlanSelectedTemplateTitle = getMatchGamePlanSelectedTemplateTitle;

function buildMatchGamePlanTemplateOptionsHtml(selectedId = '') {
    const templates = getMatchGamePlanTemplateLibrary();
    const options = [
        `<option value="">Velg mal…</option>`,
        ...templates.map(item => (
            `<option value="${escapeMatchHtml(item.id)}" ${item.id === selectedId ? 'selected' : ''}>${escapeMatchHtml(item.title)}</option>`
        ))
    ];
    return options.join('');
}

async function upsertMatchGamePlanTemplate(item) {
    const team = typeof window.getPrimaryTeam === 'function' ? window.getPrimaryTeam() : null;
    if (!team || !item?.id) return null;

    const library = getMatchGamePlanTemplateLibrary();
    const next = library.filter(entry => (
        entry.id === item.id
        || entry.title.toLowerCase() !== item.title.toLowerCase()
    ));
    const index = next.findIndex(entry => entry.id === item.id);
    if (index >= 0) next[index] = item;
    else next.push(item);

    team.kampplanTemplates = next.sort((a, b) => a.title.localeCompare(b.title, 'no'));
    if (typeof window.saveTeamToDatabase === 'function') {
        await window.saveTeamToDatabase(team);
    }
    return item;
}

async function deleteMatchGamePlanTemplate(templateId) {
    const team = typeof window.getPrimaryTeam === 'function' ? window.getPrimaryTeam() : null;
    if (!team || !templateId) return;

    team.kampplanTemplates = getMatchGamePlanTemplateLibrary().filter(item => item.id !== templateId);
    if (typeof window.saveTeamToDatabase === 'function') {
        await window.saveTeamToDatabase(team);
    }
}

function refreshMatchGamePlanNotesTemplateSelect(matchId, selectedId = '') {
    const select = document.querySelector(`[data-match-kampplan-notes-form="${matchId}"] [data-match-kampplan-template]`);
    if (!select) return;
    select.innerHTML = buildMatchGamePlanTemplateOptionsHtml(selectedId);
    select.value = selectedId || '';
}

function buildMatchGamePlanNotesHtml(match) {
    const matchId = escapeMatchHtml(match.id);
    const matchIdJs = escapeMatchJsString(match.id);
    const notesText = escapeMatchHtml(getMatchGamePlanNotesText(match));
    const selectedTemplateId = getMatchGamePlanSelectedTemplateId(match);
    const selectedTitle = escapeMatchHtml(getMatchGamePlanSelectedTemplateTitle(match));
    const hasTemplates = getMatchGamePlanTemplateLibrary().length > 0;

    return `
        <div class="match-game-plan-notes-panel" aria-label="Kampplan notater">
            <div class="match-game-plan-notes-fields" data-match-kampplan-notes-form="${matchId}">
                <div class="match-game-plan-notes-meta">
                    <div class="match-game-plan-notes-field-frame" data-notes-emblem="template">
                        <span class="match-game-plan-notes-frame-emblem" aria-hidden="true">Hent mal</span>
                        <select
                            id="match-kampplan-template-${matchId}"
                            class="portal-field"
                            data-match-kampplan-template
                            data-no-swipe
                            aria-label="Hent mal"
                            onchange="window.applyMatchGamePlanTemplate('${matchIdJs}', this.value)"
                        >
                            ${buildMatchGamePlanTemplateOptionsHtml(selectedTemplateId)}
                        </select>
                    </div>
                    <div class="match-game-plan-notes-field-frame" data-notes-emblem="title">
                        <span class="match-game-plan-notes-frame-emblem" aria-hidden="true">Malnavn</span>
                        <input
                            id="match-kampplan-template-title-${matchId}"
                            type="text"
                            class="portal-field"
                            data-match-kampplan-template-title
                            maxlength="80"
                            placeholder="F.eks. Hjemme standard"
                            value="${selectedTitle}"
                            data-no-swipe
                            aria-label="Malnavn"
                        >
                    </div>
                </div>
                <div class="match-game-plan-notes-field-frame" data-notes-emblem="notes">
                    <span class="match-game-plan-notes-frame-emblem" aria-hidden="true">Notater</span>
                    <textarea
                        id="match-kampplan-notes-${matchId}"
                        rows="10"
                        data-match-kampplan-notes="${matchId}"
                        placeholder="Skriv kampplan, fokus, instruksjoner eller andre notater her..."
                        onblur="window.saveMatchGamePlanNotes('${matchIdJs}', this)"
                        class="portal-field portal-textarea-sm match-game-plan-notes-field"
                        data-no-swipe
                        aria-label="Notater"
                    >${notesText}</textarea>
                </div>
                <div class="match-game-plan-notes-actions">
                    <button
                        type="button"
                        class="training-session-attendance-add-btn match-game-plan-notes-action-btn"
                        onclick="window.saveMatchGamePlanTemplate('${matchIdJs}')"
                        title="Lagre som mal"
                        aria-label="Lagre som mal"
                    >
                        <i class="fa-solid fa-bookmark" aria-hidden="true"></i>
                        <span>Lagre mal</span>
                    </button>
                    <button
                        type="button"
                        class="training-session-attendance-add-btn match-game-plan-notes-action-btn"
                        data-match-kampplan-clear-notes
                        onclick="window.clearMatchGamePlanNotes('${matchIdJs}')"
                        title="Tøm notater og malvalg"
                        aria-label="Tøm notater"
                    >
                        <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
                        <span>Tøm</span>
                    </button>
                    <button
                        type="button"
                        class="training-session-attendance-add-btn match-game-plan-notes-action-btn is-danger ${selectedTemplateId ? '' : 'is-hidden'}"
                        data-match-kampplan-delete-template
                        onclick="window.deleteMatchGamePlanTemplatePrompt('${matchIdJs}')"
                        title="Slett valgt mal"
                        aria-label="Slett valgt mal"
                        ${selectedTemplateId ? '' : 'hidden'}
                    >
                        <i class="fa-solid fa-trash" aria-hidden="true"></i>
                        <span>Slett mal</span>
                    </button>
                </div>
                ${hasTemplates ? '' : `
                    <p class="match-game-plan-notes-hint">Tip: lagre en mal når planen er klar, så kan du hente den på neste kamp.</p>
                `}
            </div>
        </div>
    `;
}

function renderMatchGamePlanSetPiecePage(match, planId) {
    const resolvedPlanId = String(planId || '').trim();
    if (!matchGamePlanAssignmentKeys[resolvedPlanId]) return;

    const page = document.querySelector(`[data-game-plan-page="${resolvedPlanId}"]`);
    if (!page || page.dataset.gamePlanPage !== resolvedPlanId) return;

    if (resolvedPlanId === 'defc') {
        page.innerHTML = buildMatchGamePlanDefCHtml(match);
        return;
    }

    if (resolvedPlanId === 'roller') {
        page.innerHTML = buildMatchGamePlanRolesHtml(match);
        return;
    }

    page.innerHTML = buildMatchGamePlanOffCHtml(match);
}
window.renderMatchGamePlanSetPiecePage = renderMatchGamePlanSetPiecePage;

window.refreshMatchGamePlanSetPieceTab = function(planId) {
    const resolvedPlanId = String(planId || '').trim();
    if (!matchGamePlanAssignmentKeys[resolvedPlanId]) return;
    const match = (window.activeMatches || []).find(item => item.id === window.activeDetailsId);
    if (!match) return;
    renderMatchGamePlanSetPiecePage(match, resolvedPlanId);
};

function renderMatchGamePlanOffCPage(match) {
    renderMatchGamePlanSetPiecePage(match, 'offc');
}

function renderMatchGamePlanDefCPage(match) {
    renderMatchGamePlanSetPiecePage(match, 'defc');
}

function renderMatchGamePlanRolesPage(match) {
    renderMatchGamePlanSetPiecePage(match, 'roller');
}

function renderMatchGamePlanBenchPage(match) {
    const page = document.querySelector('[data-game-plan-page="bench"]');
    if (!page) return;
    page.innerHTML = buildMatchGamePlanBenchHtml(match);
}

function syncMatchGamePlanLineupOverlayUi(match) {
    applyMatchGamePlanLineupOverlayClasses(match);

    const builder = document.querySelector('.match-detail-lineup-builder');
    if (!builder) {
        renderMatchGamePlanSamspillSummary(match);
        return;
    }

    syncMatchGamePlanLineupViewSegmentUi(match);
    renderMatchGamePlanSamspillSummary(match);
    syncMatchGamePlanLineupSaveState(match);
    syncMatchGamePlanSamspillZonePickerUi(match);
}

function renderMatchGamePlanStarter11Page(match) {
    document.querySelectorAll('.match-detail-squad-lineup > .match-detail-lineup-builder, .match-detail-squad-lineup > .match-detail-lineup-pitch-wrap').forEach(wrap => {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = buildMatchGamePlanStarter11Html(match, 'match-detail-lineup-pitch-wrap').trim();
        wrap.replaceWith(wrapper.firstElementChild);
    });
    renderMatchDetailSquadList(match);
    syncMatchGamePlanLineupOverlayUi(match);
    requestAnimationFrame(() => {
        syncMatchGamePlanPitchSamspillZoneTotals(match);
        syncMatchDetailSquadCardSizeToPitch();
        if (typeof window.drawMatchGamePlanChemistryLines === 'function') {
            window.drawMatchGamePlanChemistryLines(match);
        }
    });

    if (!window.matchGamePlanChemistryResizeBound) {
        window.matchGamePlanChemistryResizeBound = true;
        window.addEventListener('resize', () => {
            syncMatchDetailSquadCardSizeToPitch();
            const activeMatch = (window.activeMatches || []).find(item => item.id === window.activeDetailsId);
            if (activeMatch && typeof window.drawMatchGamePlanChemistryLines === 'function') {
                window.drawMatchGamePlanChemistryLines(activeMatch);
            }
        });
    }
}

window.setMatchGamePlanSamspillZoneSelection = function(matchId, zoneId) {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match) return;

    const overlayState = getMatchGamePlanLineupOverlayState(match);
    window.matchGamePlanSamspillZoneFocus = window.matchGamePlanSamspillZoneFocus || {};

    if (zoneId === 'av') {
        overlayState.samspill = false;
        delete window.matchGamePlanSamspillZoneFocus[match.id];
    } else if (!zoneId || zoneId === 'alle') {
        overlayState.samspill = true;
        delete window.matchGamePlanSamspillZoneFocus[match.id];
    } else if (getMatchGamePlanSamspillZonePositions(match)[zoneId]) {
        overlayState.samspill = true;
        window.matchGamePlanSamspillZoneFocus[match.id] = zoneId;
    }

    syncMatchGamePlanLineupOverlayUi(match);

    if (typeof window.drawMatchGamePlanChemistryLines === 'function') {
        window.drawMatchGamePlanChemistryLines(match);
    }
};

window.setMatchGamePlanLineupStatsMenuSelection = function(matchId, optionId) {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match) return;

    const overlayState = getMatchGamePlanLineupOverlayState(match);

    if (optionId === 'av') {
        matchGamePlanLineupOverlayOptions.forEach(option => {
            overlayState[option.id] = false;
        });
    } else if (matchGamePlanLineupOverlayOptions.some(option => option.id === optionId)) {
        overlayState[optionId] = !overlayState[optionId];
    }

    syncMatchGamePlanLineupOverlayUi(match);

    if (typeof window.drawMatchGamePlanChemistryLines === 'function') {
        window.drawMatchGamePlanChemistryLines(match);
    }
};

window.toggleMatchGamePlanLineupView = function(matchId, viewKey) {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match || !viewKey) return;

    const overlayState = getMatchGamePlanLineupOverlayState(match);

    if (viewKey === 'samspill') {
        overlayState.samspill = !overlayState.samspill;
        if (!overlayState.samspill) {
            clearMatchGamePlanSamspillZoneFocus(match);
        }
    } else if (matchGamePlanLineupOverlayOptions.some(option => option.id === viewKey)) {
        overlayState[viewKey] = !overlayState[viewKey];
    } else {
        return;
    }

    syncMatchGamePlanLineupOverlayUi(match);

    if (typeof window.drawMatchGamePlanChemistryLines === 'function') {
        window.drawMatchGamePlanChemistryLines(match);
    }
};

window.toggleMatchGamePlanLineupOverlay = function(matchId, overlayKey) {
    window.toggleMatchGamePlanLineupView(matchId, overlayKey);
};

function ensureMatchGamePlanSamspillLabelLayer(pitch) {
    let layer = pitch.querySelector('[data-samspill-line-labels]');
    if (!layer) {
        layer = document.createElement('div');
        layer.className = 'match-game-plan-samspill-line-labels';
        layer.dataset.samspillLineLabels = '';
        layer.setAttribute('aria-hidden', 'true');
        pitch.appendChild(layer);
    }
    return layer;
}

function clearMatchGamePlanSamspillLineLabels(pitch) {
    const layer = pitch?.querySelector('[data-samspill-line-labels]');
    if (layer) layer.innerHTML = '';
}

function getMatchGamePlanPitchValueTextStyle(builder) {
    const photo = builder?.querySelector(
        '.match-detail-lineup-pitch-wrap .match-game-plan-lineup-card.is-filled .match-game-plan-lineup-photo-area'
    );
    if (!photo) return null;

    const probe = document.createElement('span');
    probe.className = 'match-game-plan-lineup-card-overlay match-game-plan-lineup-card-overlay-bidrag';
    probe.textContent = '0';
    probe.setAttribute('aria-hidden', 'true');
    probe.style.setProperty('display', 'inline-flex', 'important');
    probe.style.visibility = 'hidden';
    probe.style.position = 'absolute';
    probe.style.left = '50%';
    probe.style.top = '50%';
    probe.style.pointerEvents = 'none';
    photo.appendChild(probe);

    const computed = window.getComputedStyle(probe);
    const textStyle = {
        fontSize: computed.fontSize,
        fontWeight: computed.fontWeight,
        letterSpacing: computed.letterSpacing,
        lineHeight: computed.lineHeight,
        color: computed.color,
        textShadow: computed.textShadow,
        fontFamily: computed.fontFamily
    };

    probe.remove();
    return textStyle;
}

function applyMatchGamePlanPitchValueTextStyle(element, textStyle) {
    if (!textStyle) return;
    element.style.fontSize = textStyle.fontSize;
    element.style.fontWeight = textStyle.fontWeight;
    element.style.letterSpacing = textStyle.letterSpacing;
    element.style.lineHeight = textStyle.lineHeight;
    element.style.color = textStyle.color;
    element.style.textShadow = textStyle.textShadow;
    element.style.fontFamily = textStyle.fontFamily;
}

function renderMatchGamePlanSamspillLineLabels(pitch, pairResults, textStyle) {
    const layer = ensureMatchGamePlanSamspillLabelLayer(pitch);
    layer.innerHTML = '';

    const positions = typeof window.getSamspillScoreLabelPositions === 'function'
        ? window.getSamspillScoreLabelPositions(pairResults.map(entry => entry.coords))
        : pairResults.map(entry => ({
            x: (entry.coords.x1 + entry.coords.x2) / 2,
            y: (entry.coords.y1 + entry.coords.y2) / 2
        }));

    pairResults.forEach((entry, index) => {
        const point = positions[index] || {
            x: (entry.coords.x1 + entry.coords.x2) / 2,
            y: (entry.coords.y1 + entry.coords.y2) / 2
        };
        const score = Number(entry.samspill?.score) || 0;
        const status = entry.samspill?.status || entry.samspill?.tone || 'unknown';
        const label = document.createElement('span');
        label.className = `match-game-plan-samspill-line-score is-tone-${status}`;
        label.style.left = `${point.x}%`;
        label.style.top = `${point.y}%`;
        label.textContent = score > 0 ? String(score) : '–';
        if (textStyle) {
            label.style.fontSize = textStyle.fontSize;
            label.style.fontWeight = textStyle.fontWeight;
            label.style.letterSpacing = textStyle.letterSpacing;
            label.style.fontFamily = textStyle.fontFamily;
        }
        layer.appendChild(label);
    });
}

window.drawMatchGamePlanChemistryLines = function(match) {
    const builder = document.querySelector('.match-detail-lineup-builder');
    const svg = builder?.querySelector('.match-game-plan-chemistry-lines');
    const pitch = builder?.querySelector('.match-game-plan-pitch');
    const overlayState = getMatchGamePlanLineupOverlayState(match);
    const samspillVisible = isMatchGamePlanSamspillSummaryVisible(builder, overlayState);

    renderMatchGamePlanSamspillSummary(match);
    if (svg) svg.innerHTML = '';
    clearMatchGamePlanSamspillLineLabels(pitch);
    if (!svg || !pitch || !samspillVisible) return;

    const pitchRect = pitch.getBoundingClientRect();
    if (!pitchRect.width || !pitchRect.height) return;

    const pairResults = collectMatchGamePlanSamspillPairs(match)
        .map(pair => {
        const cardA = builder.querySelector(`[data-game-plan-node="${pair.posA}"]`);
        const cardB = builder.querySelector(`[data-game-plan-node="${pair.posB}"]`);
        if (!cardA || !cardB) return null;

        const rectA = cardA.getBoundingClientRect();
        const rectB = cardB.getBoundingClientRect();

        return {
            samspill: {
                status: pair.status,
                tone: pair.status,
                score: pair.score,
                reason: pair.reason,
                tooltip: pair.reason,
                positionalRelevance: pair.relevance
            },
            relevance: pair.relevance,
            coords: {
                x1: ((rectA.left + rectA.width / 2 - pitchRect.left) / pitchRect.width) * 100,
                y1: ((rectA.top + rectA.height / 2 - pitchRect.top) / pitchRect.height) * 100,
                x2: ((rectB.left + rectB.width / 2 - pitchRect.left) / pitchRect.width) * 100,
                y2: ((rectB.top + rectB.height / 2 - pitchRect.top) / pitchRect.height) * 100
            }
        };
    }).filter(Boolean);

    const formationId = getMatchGamePlanDraftFormation(match);
    const useFormationConnections = typeof window.hasMatchGamePlanSamspillConnections === 'function'
        && window.hasMatchGamePlanSamspillConnections(formationId);

    const drawnPairs = pairResults
        .sort((a, b) => b.relevance - a.relevance)
        .slice(0, useFormationConnections ? pairResults.length : 14);

    drawnPairs.forEach(entry => {
        if (typeof window.appendSamspillLine !== 'function') return;

        window.appendSamspillLine(svg, entry.coords, entry.samspill, {
            context: 'match-plan',
            showScoreLabel: false
        });
    });

    renderMatchGamePlanSamspillLineLabels(
        pitch,
        drawnPairs,
        getMatchGamePlanPitchValueTextStyle(builder)
    );
};

function buildMatchGamePlanTabContentHtml(match, tab) {
    if (tab.id === 'offc') {
        return buildMatchGamePlanOffCHtml(match);
    }

    if (tab.id === 'defc') {
        return buildMatchGamePlanDefCHtml(match);
    }

    if (tab.id === 'roller') {
        return buildMatchGamePlanRolesHtml(match);
    }

    if (tab.id === 'bench') {
        return buildMatchGamePlanBenchHtml(match);
    }

    if (tab.id === 'kampplan') {
        return buildMatchGamePlanNotesHtml(match);
    }

    return `
        <div class="match-game-plan-empty">
            <i class="fa-solid fa-clipboard-list"></i>
            <span>${escapeMatchHtml(tab.label)} kommer her.</span>
        </div>
    `;
}

function ensureMatchGamePlanPitchPages(root = document) {
    ['offc', 'defc', 'roller', 'bench', 'kampplan'].forEach(tabId => {
        const page = root.querySelector(`[data-game-plan-page="${tabId}"]`);
        if (!page) return;

        const hasPitch = page.querySelector('.match-game-plan-pitch-wrap');
        const hasSetPieceNodes = page.querySelector('.match-game-plan-diagram-node');
        const hasSetPieceControls = page.querySelector('.match-game-plan-offc-controls');
        const hasBenchPanel = page.querySelector('.match-game-plan-bench-panel');
        const hasNotesPanel = page.querySelector('.match-game-plan-notes-panel');
        if ((tabId === 'offc' || tabId === 'defc') && (!hasPitch || !hasSetPieceNodes || !hasSetPieceControls)) {
            const match = (window.activeMatches || []).find(item => item.id === window.activeDetailsId);
            if (!match) return;
            page.innerHTML = tabId === 'defc'
                ? buildMatchGamePlanDefCHtml(match)
                : buildMatchGamePlanOffCHtml(match);
            return;
        }
        if (tabId === 'roller' && (
            !hasPitch
            || !hasSetPieceControls
            || !page.querySelector('.match-game-plan-setpiece-layout')
        )) {
            const match = (window.activeMatches || []).find(item => item.id === window.activeDetailsId);
            if (!match) return;
            page.innerHTML = buildMatchGamePlanRolesHtml(match);
            return;
        }
        if (tabId === 'bench' && (
            !hasBenchPanel
            || !page.querySelector('.match-game-plan-bench-layout')
        )) {
            const match = (window.activeMatches || []).find(item => item.id === window.activeDetailsId);
            if (!match) return;
            page.innerHTML = buildMatchGamePlanBenchHtml(match);
            return;
        }
        if (tabId === 'kampplan') {
            if (hasNotesPanel) return;
            const match = (window.activeMatches || []).find(item => item.id === window.activeDetailsId);
            if (!match) return;
            page.innerHTML = buildMatchGamePlanNotesHtml(match);
            return;
        }
        if (hasPitch) return;

        const match = (window.activeMatches || []).find(item => item.id === window.activeDetailsId);
        page.innerHTML = tabId === 'bench' && match
            ? buildMatchGamePlanBenchHtml(match)
            : buildMatchGamePlanPitchHtml({
                ariaLabel: `${matchGamePlanTabs.find(item => item.id === tabId)?.label || tabId} bane`
            });
    });
}

function resolveMatchPrintPlayer(match, value) {
    if (!value) return null;
    if (typeof window.findPlayerByRef === 'function') {
        const byRef = window.findPlayerByRef(value);
        if (byRef) return byRef;
    }
    const byId = findMatchGamePlanPlayerById(match, value);
    if (byId) return byId;

    const lineupPlayers = Object.values(getMatchGamePlanDraftLineup(match) || {}).filter(Boolean);
    const fromLineup = lineupPlayers.find(player => getMatchGamePlanStarterPlayerValue(player) === value);
    if (fromLineup) return fromLineup;

    const attending = typeof getMatchDetailAttendingPlayers === 'function'
        ? getMatchDetailAttendingPlayers(match)
        : [];
    const fromAttending = attending.find(player => getMatchGamePlanStarterPlayerValue(player) === value);
    if (fromAttending) return fromAttending;

    return (window.activePlayers || []).find(player =>
        player.id === value || player.navn === value
    ) || null;
}

function getMatchPrintPlayerLabel(player) {
    if (!player) return '—';
    return getMatchGamePlanPlayerShortName(player);
}

function getMatchPrintJersey(player, match) {
    const jersey = getMatchSeasonPlayerView(player, match).draktnummer;
    return jersey !== '' && jersey != null ? String(jersey) : '—';
}

function buildMatchPrintPitchHtml(match, planId) {
    const isDefC = planId === 'defc';
    const positions = isDefC ? matchGamePlanDefCPositions : matchGamePlanOffCPositions;
    const assignments = getMatchGamePlanSetPieceAssignments(match, planId);
    const label = isDefC ? 'Defensiv corner' : 'Offensiv corner';
    const markersHtml = Object.entries(positions).map(([value, coords]) => {
        const stored = String(assignments[value] || '').trim();
        return `
            <span
                class="match-print-pitch-marker ${stored ? 'is-filled' : 'is-empty'}"
                data-print-slot="${escapeMatchHtml(value)}"
                data-print-plan="${escapeMatchHtml(planId)}"
                style="top: ${coords.top}; left: ${coords.left};"
                aria-hidden="true"
            >
                <span class="match-print-pitch-marker-num">${escapeMatchHtml(value)}</span>
            </span>
        `;
    }).join('');
    const ballHtml = isDefC
        ? '<span class="match-print-pitch-ball" style="top: 6%; left: 94%;" aria-hidden="true"></span>'
        : '';

    // Same attacking half-pitch geometry as on-screen OffC/DefC (goal at top, halfway at bottom).
    return `
        <div class="match-print-pitch match-print-pitch-setpiece" aria-label="${escapeMatchHtml(label)} bane">
            <div class="match-print-pitch-field">
                <span class="match-print-pitch-halfway" aria-hidden="true"></span>
                <span class="match-print-pitch-center-circle" aria-hidden="true"></span>
                <span class="match-print-pitch-box match-print-pitch-box-16" aria-hidden="true" title="16 m"></span>
                <span class="match-print-pitch-box-5m" aria-hidden="true" title="5 m"></span>
                <span class="match-print-pitch-arc" aria-hidden="true" title="16 m-bue"></span>
                <span class="match-print-pitch-spot" aria-hidden="true" title="Straffemerke"></span>
                <span class="match-print-pitch-goal" aria-hidden="true"></span>
                ${ballHtml}
                ${markersHtml}
            </div>
        </div>
    `;
}

function buildMatchPrintSetPieceListHtml(match, planId) {
    const assignments = getMatchGamePlanSetPieceAssignments(match, planId);
    const slots = getMatchGamePlanSetPieceSlotIds(planId);

    return `
        <ul class="match-print-list match-print-setpiece-list">
            ${slots.map(slot => {
                const player = resolveMatchPrintPlayer(match, assignments[slot] || '');
                const label = getMatchPrintPlayerLabel(player);
                return `
                    <li class="${player ? 'is-filled' : 'is-empty'}">
                        <span class="match-print-slot">${escapeMatchHtml(slot)}</span>
                        <span class="match-print-name">${escapeMatchHtml(label)}</span>
                    </li>
                `;
            }).join('')}
        </ul>
    `;
}

function buildMatchPrintSetPieceBlockHtml(match, planId) {
    const title = planId === 'defc' ? 'Defensiv corner' : 'Offensiv corner';
    const counts = countMatchGamePlanFilledSlots(match, planId);
    const countLabel = `${counts.filled}/${counts.total}`;

    return `
        <section class="match-print-setpiece-block">
            <h2>${escapeMatchHtml(title)} <span class="match-print-formation">(${escapeMatchHtml(countLabel)})</span></h2>
            ${buildMatchPrintPitchHtml(match, planId)}
            ${buildMatchPrintSetPieceListHtml(match, planId)}
        </section>
    `;
}

function buildMatchPrintLineupHtml(match) {
    const formationId = getMatchGamePlanDraftFormation(match);
    const lineup = getMatchGamePlanDraftLineup(match);
    const positionIds = getMatchGamePlanFormationPositionIds(formationId)
        .slice()
        .sort(compareMatchGamePlanPositions);

    return `
        <section class="match-print-section">
            <h2>Lagoppstilling <span class="match-print-formation">(${escapeMatchHtml(formationId)})</span></h2>
            <ul class="match-print-list match-print-lineup-list">
                ${positionIds.map(posId => {
                    const player = lineup[posId] || null;
                    return `
                        <li>
                            <span class="match-print-jersey">${escapeMatchHtml(getMatchPrintJersey(player, match))}</span>
                            <span class="match-print-pos">${escapeMatchHtml(getMatchGamePlanPositionLabel(posId))}</span>
                            <span class="match-print-name">${escapeMatchHtml(getMatchPrintPlayerLabel(player))}</span>
                        </li>
                    `;
                }).join('')}
            </ul>
        </section>
    `;
}

function buildMatchPrintRolesHtml(match) {
    const assignments = getMatchGamePlanSetPieceAssignments(match, 'roller');
    const counts = countMatchGamePlanFilledSlots(match, 'roller');
    const countLabel = `${counts.filled}/${counts.total}`;

    return `
        <section class="match-print-section match-print-roles-section">
            <h2>Roller <span class="match-print-formation">(${escapeMatchHtml(countLabel)})</span></h2>
            <ul class="match-print-list match-print-roles-list">
                ${matchGamePlanRoleSlots.map(slot => {
                    const player = resolveMatchPrintPlayer(match, assignments[slot] || '');
                    return `
                        <li class="${player ? 'is-filled' : 'is-empty'}">
                            <span class="match-print-slot">${escapeMatchHtml(getMatchGamePlanRoleLabel(slot))}</span>
                            <span class="match-print-name">${escapeMatchHtml(getMatchPrintPlayerLabel(player))}</span>
                        </li>
                    `;
                }).join('')}
            </ul>
        </section>
    `;
}

function getMatchPrintBenchPlanItems(match) {
    const lineup = getMatchGamePlanDraftLineup(match);
    const starterKeys = new Set(
        Object.values(lineup || {})
            .filter(Boolean)
            .map(player => getMatchGamePlanStarterPlayerValue(player))
    );
    const plan = getMatchGamePlanBenchAssignments(match);
    const seen = new Set();
    const items = [];

    const pushPlayer = (player, playerKey) => {
        const key = playerKey || getMatchGamePlanStarterPlayerValue(player);
        if (!key || seen.has(key) || starterKeys.has(key)) return;
        seen.add(key);
        items.push({
            player,
            playerKey: key,
            assignment: getMatchGamePlanBenchAssignment(match, key)
        });
    };

    getMatchGamePlanBenchPlayers(match).forEach(player => pushPlayer(player));

    Object.keys(plan || {}).forEach(playerKey => {
        if (seen.has(playerKey) || starterKeys.has(playerKey)) return;
        const player = resolveMatchPrintPlayer(match, playerKey);
        if (!player) return;
        pushPlayer(player, playerKey);
    });

    return items.sort((a, b) => {
        const minuteA = a.assignment.minute ? Number(a.assignment.minute) : 999;
        const minuteB = b.assignment.minute ? Number(b.assignment.minute) : 999;
        if (minuteA !== minuteB) return minuteA - minuteB;
        const jerseyA = matchSeasonJerseySort(a.player, match);
        const jerseyB = matchSeasonJerseySort(b.player, match);
        if (jerseyA !== jerseyB) return jerseyA - jerseyB;
        return getMatchPrintPlayerLabel(a.player).localeCompare(getMatchPrintPlayerLabel(b.player));
    });
}

function buildMatchPrintBenchPlanHtml(match) {
    const items = getMatchPrintBenchPlanItems(match);

    return `
        <section class="match-print-section match-print-bench-section">
            <h2>Bytter</h2>
            ${items.length ? `
                <table class="match-print-bench-table">
                    <thead>
                        <tr>
                            <th scope="col">Tid</th>
                            <th scope="col">Nr</th>
                            <th scope="col">Spiller</th>
                            <th scope="col">Posisjon</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(({ player, assignment }) => {
                            const minute = assignment.minute ? `${assignment.minute}'` : '—';
                            const position = assignment.position
                                ? getMatchGamePlanPositionLabel(assignment.position)
                                : '—';
                            const jersey = getMatchPrintJersey(player, match);
                            return `
                                <tr>
                                    <td class="match-print-minute">${escapeMatchHtml(minute)}</td>
                                    <td class="match-print-jersey">${escapeMatchHtml(jersey)}</td>
                                    <td class="match-print-name">${escapeMatchHtml(getMatchPrintPlayerLabel(player))}</td>
                                    <td class="match-print-pos">${escapeMatchHtml(position)}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            ` : `
                <p class="match-print-empty">Ingen innbyttere i troppen.</p>
            `}
        </section>
    `;
}

function buildMatchPrintPitchChipsHtml(match, briefing = null) {
    const totals = getMatchGamePlanPitchXiTotals(match);
    const hasPlayers = totals.playerCount > 0;
    const tones = totals.tones || {};
    const formHint = hasPlayers ? getMatchGamePlanPitchXiFormHint(match) : null;
    const formUpgrade = formHint?.type === 'upgrade' ? formHint : null;
    const samspillBriefing = briefing || (
        typeof getMatchGamePlanSamspillBriefing === 'function'
            ? getMatchGamePlanSamspillBriefing(match)
            : { totals: { lines: [] } }
    );
    const lineById = Object.fromEntries(
        (samspillBriefing?.totals?.lines || []).map((line) => [line.id, line])
    );
    const troppMedians = getMatchGamePlanPitchSamspillTroppMedians(match);

    const xiChips = [
        {
            key: 'sesong',
            label: 'Sesong',
            value: formatMatchGamePlanPitchXiTotal(totals.sesong, { hasPlayers }),
            tone: tones.sesong || 'muted'
        },
        {
            key: 'kampbidrag',
            label: 'Kampbidrag',
            value: formatMatchGamePlanPitchXiTotal(totals.kampbidrag, { hasPlayers }),
            tone: tones.kampbidrag || 'muted'
        },
        {
            key: 'form',
            label: 'Form',
            value: formatMatchGamePlanPitchXiTotal(totals.form, { hasPlayers }),
            tone: tones.form || 'muted',
            note: formUpgrade
                ? `↑ ${formUpgrade.benchName || ''}`.trim()
                : ''
        },
        {
            key: 'snittbors',
            label: 'Snittbørs',
            value: formatMatchGamePlanPitchXiTotal(totals.snittBors, { decimals: 1, hasPlayers }),
            tone: tones.snittBors || 'muted'
        }
    ];

    const zoneChips = [
        { id: 'lag', label: 'Lag' },
        { id: 'angrep', label: 'Angrep' },
        { id: 'midtbane', label: 'Midtbane' },
        { id: 'forsvar', label: 'Forsvar' }
    ].map(({ id, label }) => {
        const line = lineById[id] || null;
        const score = line?.score;
        const bestScore = line?.bestScore;
        const hasBest = bestScore != null && score != null && bestScore > score;
        return {
            key: id,
            label,
            value: score == null
                ? '-'
                : (hasBest ? `${score}/${bestScore}` : String(score)),
            tone: getMatchGamePlanPitchSamspillZoneTone(score, troppMedians[id]),
            note: hasBest ? (line.bestHint || line.bestNames || '') : ''
        };
    });

    const chips = [...xiChips, ...zoneChips];
    return `
        <div class="match-print-pitch-chips" aria-label="XI- og samspillchipper">
            <ul class="match-print-pitch-chips-list">
                ${chips.map((chip) => `
                    <li class="match-print-pitch-chip is-${escapeMatchHtml(chip.tone || 'muted')}">
                        <span class="match-print-pitch-chip-label">${escapeMatchHtml(chip.label)}</span>
                        <span class="match-print-pitch-chip-value">${escapeMatchHtml(chip.value)}</span>
                        ${chip.note
                            ? `<span class="match-print-pitch-chip-note">${escapeMatchHtml(chip.note)}</span>`
                            : ''}
                    </li>
                `).join('')}
            </ul>
        </div>
    `;
}

function buildMatchPrintSamspillHtml(match) {
    const briefing = getMatchGamePlanSamspillBriefing(match);
    return `
        <section class="match-print-section match-print-samspill-section">
            <h2>Samspillanalyse</h2>
            ${buildMatchPrintPitchChipsHtml(match, briefing)}
        </section>
    `;
}

function buildMatchPrintUtviklingsmomentHtml(match) {
    const players = typeof getMatchDetailAttendingPlayers === 'function'
        ? getMatchDetailAttendingPlayers(match)
        : [];

    return `
        <section class="match-print-section match-print-utvikling-section">
            <h2>Utviklingsmoment</h2>
            ${players.length ? `
                <table class="match-print-utvikling-table">
                    <thead>
                        <tr>
                            <th scope="col">Nr</th>
                            <th scope="col">Spiller</th>
                            <th scope="col">Fokus</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${players.map((player) => {
                            const moment = String(player?.utviklingsmoment || '').trim();
                            return `
                                <tr>
                                    <td class="match-print-jersey">${escapeMatchHtml(getMatchPrintJersey(player, match))}</td>
                                    <td class="match-print-name">${escapeMatchHtml(getMatchPrintPlayerLabel(player))}</td>
                                    <td class="match-print-utvikling-text">${
                                        moment
                                            ? escapeMatchHtml(moment)
                                            : '<span class="match-print-empty">—</span>'
                                    }</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            ` : `
                <p class="match-print-empty">Ingen spillere i kamptroppen.</p>
            `}
        </section>
    `;
}

function buildMatchPrintKampplanNotesHtml(match) {
    const liveNotes = document.querySelector(
        `[data-match-kampplan-notes-form="${match?.id}"] [data-match-kampplan-notes]`
    )?.value;
    const notesText = String(
        (typeof liveNotes === 'string' ? liveNotes : getMatchGamePlanNotesText(match)) || ''
    ).trim();
    const liveTemplateId = document.querySelector(
        `[data-match-kampplan-notes-form="${match?.id}"] [data-match-kampplan-template]`
    )?.value;
    const template = getMatchGamePlanTemplateById(liveTemplateId || match?.kampplanTemplateId);
    const subtitle = template?.title ? ` <span class="match-print-formation">(${escapeMatchHtml(template.title)})</span>` : '';

    return `
        <section class="match-print-section match-print-kampplan-section">
            <h2>Notater${subtitle}</h2>
            ${notesText
                ? `<div class="match-print-kampplan-notes">${escapeMatchHtml(notesText)}</div>`
                : `<p class="match-print-empty">Ingen notater skrevet.</p>`
            }
        </section>
    `;
}

function buildMatchPrintSheetHtml(match) {
    const data = getMatchCardPresentation(match);
    const sides = typeof window.getMatchCardSides === 'function' ? window.getMatchCardSides(match) : null;
    const title = sides
        ? `${sides.left.name} – ${sides.right.name}`
        : `Bækkelaget – ${match.opponent || 'Motstander'}`;
    const metaParts = [
        data.dateLabel,
        match.time || null,
        match.pitch || null,
        data.matchTypeLabel
    ].filter(Boolean);

    return `
        <header class="match-print-header">
            <h1>${escapeMatchHtml(title)}</h1>
            <p class="match-print-meta">${escapeMatchHtml(metaParts.join('  ·  '))}</p>
        </header>
        <div class="match-print-page match-print-page-1">
            ${buildMatchPrintLineupHtml(match)}
            <div class="match-print-setpiece-grid">
                ${buildMatchPrintSetPieceBlockHtml(match, 'offc')}
                ${buildMatchPrintSetPieceBlockHtml(match, 'defc')}
            </div>
        </div>
        <div class="match-print-page-break" aria-hidden="true">&nbsp;</div>
        <div class="match-print-page match-print-page-2">
            ${buildMatchPrintRolesHtml(match)}
            ${buildMatchPrintBenchPlanHtml(match)}
            ${buildMatchPrintKampplanNotesHtml(match)}
        </div>
        <div class="match-print-page-break" aria-hidden="true">&nbsp;</div>
        <div class="match-print-page match-print-page-3">
            ${buildMatchPrintSamspillHtml(match)}
            ${buildMatchPrintUtviklingsmomentHtml(match)}
        </div>
    `;
}

function cleanupMatchPrintSheet() {
    document.documentElement.classList.remove('is-printing-match-sheet');
    document.body.classList.remove('is-printing-match-sheet');
    document.getElementById('match-print-sheet')?.remove();
    if (window._matchPrintCleanup) {
        window.removeEventListener('afterprint', window._matchPrintCleanup);
        window._matchPrintCleanup = null;
    }
    if (window._matchPrintCleanupTimer) {
        clearTimeout(window._matchPrintCleanupTimer);
        window._matchPrintCleanupTimer = null;
    }
}

window.printMatchSheet = function() {
    const match = (window.activeMatches || []).find(item => item.id === window.activeDetailsId);
    if (!match) return;

    cleanupMatchPrintSheet();

    const sheet = document.createElement('div');
    sheet.id = 'match-print-sheet';
    sheet.setAttribute('aria-hidden', 'true');
    sheet.innerHTML = buildMatchPrintSheetHtml(match);
    document.body.appendChild(sheet);
    document.documentElement.classList.add('is-printing-match-sheet');
    document.body.classList.add('is-printing-match-sheet');

    const cleanup = () => cleanupMatchPrintSheet();
    window._matchPrintCleanup = cleanup;
    window.addEventListener('afterprint', cleanup);
    window._matchPrintCleanupTimer = setTimeout(cleanup, 60000);

    requestAnimationFrame(() => {
        window.print();
    });
};

function buildMatchGamePlanHtml(match) {
    return `
        <div class="match-game-plan-tabs-wrap" data-no-swipe>
            <div class="match-game-plan-tabs" id="match-game-plan-tabs" role="tablist" aria-label="Kampplan meny" data-no-swipe>
                ${matchGamePlanTabs.map((tab, index) => {
                    const badgeMeta = getMatchGamePlanTabBadgeMeta(match, tab.id);
                    const ariaLabel = badgeMeta
                        ? `${tab.label}, ${badgeMeta.label}`
                        : tab.label;
                    return `
                    <button
                        type="button"
                        class="match-game-plan-tab has-icon ${index === 0 ? 'is-active' : ''}"
                        role="tab"
                        aria-selected="${index === 0 ? 'true' : 'false'}"
                        title="${escapeMatchHtml(tab.label)}"
                        aria-label="${escapeMatchHtml(ariaLabel)}"
                        onclick="window.goToMatchGamePlanTab('${tab.id}')"
                        data-game-plan-tab="${tab.id}"
                        data-no-swipe
                    >${buildMatchGamePlanTabIconHtml(tab, match)}</button>
                `;
                }).join('')}
                <button
                    type="button"
                    class="match-game-plan-tab has-icon match-game-plan-print-tab"
                    title="Skriv ut lagoppstilling og kampplan"
                    aria-label="Skriv ut lagoppstilling og kampplan"
                    onclick="event.preventDefault(); event.stopPropagation(); window.printMatchSheet()"
                    data-no-swipe
                >
                    <i class="fa-solid fa-print match-game-plan-tab-fa" aria-hidden="true"></i>
                </button>
            </div>
        </div>

        <div class="match-game-plan-content-scroll" id="match-game-plan-content-scroll" data-no-swipe>
            ${matchGamePlanTabs.map(tab => `
                <section class="match-game-plan-page" data-game-plan-page="${tab.id}" aria-label="${escapeMatchHtml(tab.label)}">
                    ${buildMatchGamePlanTabContentHtml(match, tab)}
                </section>
            `).join('')}
        </div>
    `;
}

function syncMatchListTimeFilterChrome(filterType, upcomingCount, pastCount) {
    const btnKommende = document.getElementById('btn-filter-kommende');
    const btnTidligere = document.getElementById('btn-filter-tidligere');
    const upcomingCountEl = document.getElementById('matchFilterUpcomingCount');
    const pastCountEl = document.getElementById('matchFilterPastCount');
    const isUpcoming = filterType !== 'tidligere';
    const activeClass = 'bsk-btn bsk-btn-chip match-filter-btn is-active';
    const inactiveClass = 'bsk-btn bsk-btn-chip match-filter-btn';

    if (upcomingCountEl) upcomingCountEl.textContent = String(upcomingCount);
    if (pastCountEl) pastCountEl.textContent = String(pastCount);

    if (!btnKommende || !btnTidligere) return;

    btnKommende.className = `${isUpcoming ? activeClass : inactiveClass}${upcomingCount === 0 ? ' is-zero' : ''}`;
    btnTidligere.className = `${isUpcoming ? inactiveClass : activeClass}${pastCount === 0 ? ' is-zero' : ''}`;
    btnKommende.setAttribute('aria-selected', isUpcoming ? 'true' : 'false');
    btnTidligere.setAttribute('aria-selected', isUpcoming ? 'false' : 'true');
    btnKommende.setAttribute('aria-label', `Kommende, ${upcomingCount} ${upcomingCount === 1 ? 'kamp' : 'kamper'}`);
    btnTidligere.setAttribute('aria-label', `Tidligere, ${pastCount} ${pastCount === 1 ? 'kamp' : 'kamper'}`);
}

function setMatchTimeFilter(filterType) {
    window.matchListTimeFilterUserChosen = true;
    window.matchListTimeFilterDecided = true;
    window.activeTimeFilter = filterType === 'tidligere' ? 'tidligere' : 'kommende';
    applyFilters();
}

function populateMatchModalPenaltyFields(matchObj) {
    const penaltyParts = matchObj?.penaltyResult ? parseScore(matchObj.penaltyResult) : null;
    const decidedByPenalties = document.getElementById('match-decided-by-penalties');
    const penaltyBsk = document.getElementById('match-penalty-bsk');
    const penaltyOpponent = document.getElementById('match-penalty-opponent');

    if (decidedByPenalties) decidedByPenalties.checked = Boolean(penaltyParts);
    if (penaltyBsk) penaltyBsk.value = penaltyParts ? String(penaltyParts.bsk) : '';
    if (penaltyOpponent) penaltyOpponent.value = penaltyParts ? String(penaltyParts.opponent) : '';
}

window.toggleMatchModalPenaltyFields = function() {
    const matchType = document.getElementById('matchType')?.value;
    const penaltyFields = document.getElementById('match-penalty-fields');
    const penaltyScoreFields = document.getElementById('match-penalty-score-fields');
    const decidedByPenalties = document.getElementById('match-decided-by-penalties');
    const isCup = matchType === 'Cup';

    if (penaltyFields) penaltyFields.classList.toggle('hidden', !isCup);
    if (!isCup && decidedByPenalties) decidedByPenalties.checked = false;
    if (penaltyScoreFields) {
        penaltyScoreFields.classList.toggle('hidden', !isCup || !decidedByPenalties?.checked);
    }
};

window.openMatchModal = function(editId = null) {
    const modal = document.getElementById('matchModal');
    const headerAction = document.getElementById('matchModalHeaderAction');
    document.getElementById('matchForm').reset();
    document.getElementById('editMatchId').value = '';
    updateDynamicSelectors();

    if (editId) {
        const matchObj = (window.activeMatches || []).find(m => m.id === editId);

        if (matchObj) {
            document.getElementById('modalTitle').innerHTML = `<i class="fa-solid fa-pen-to-square text-bsk-yellow"></i> Endre kamp`;
            if (headerAction) {
                headerAction.innerHTML = '<i class="fa-solid fa-trash"></i>';
                headerAction.title = 'Slett kamp';
                headerAction.setAttribute('aria-label', 'Slett kamp');
                headerAction.setAttribute('onclick', 'window.promptDeleteCurrentMatch()');
                headerAction.classList.add('calendar-action-danger');
            }
            document.getElementById('editMatchId').value = matchObj.id;
            document.getElementById('matchDate').value = matchObj.date;
            document.getElementById('matchTime').value = matchObj.time || '';
            document.getElementById('opponent').value = matchObj.opponent;
            document.getElementById('pitch').value = matchObj.pitch || '';
            document.getElementById('matchType').value = matchObj.matchType;
            document.getElementById('matchGroup').value = matchObj.matchGroup || window.getPrimaryTeamName();
            document.getElementById('matchVenue').value = getMatchVenue(matchObj);
            document.getElementById('result').value = matchObj.result || '';
            populateMatchModalPenaltyFields(matchObj);
        }
    } else {
        document.getElementById('modalTitle').innerHTML = `<i class="fa-solid fa-calendar-plus text-bsk-yellow"></i> Registrer Ny Kamp`;
        if (headerAction) {
            headerAction.innerHTML = '<i class="fa-solid fa-xmark"></i>';
            headerAction.title = 'Lukk';
            headerAction.setAttribute('aria-label', 'Lukk');
            headerAction.setAttribute('onclick', 'window.closeMatchModal()');
            headerAction.classList.remove('calendar-action-danger');
        }
        document.getElementById('matchVenue').value = 'Hjemme';
        document.getElementById('matchGroup').value = window.getPrimaryTeamName();
    }

    window.toggleMatchModalPenaltyFields();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
};

window.closeMatchModal = function() {
    document.getElementById('matchModal').classList.add('hidden');
    document.getElementById('matchModal').classList.remove('flex');
};

window.promptDeleteCurrentMatch = function() {
    const matchId = document.getElementById('editMatchId')?.value;
    if (!matchId) return;

    window.customConfirm("Slette kamp?", "Er du sikker på at du ønsker å slette denne kampen permanent fra terminlisten?", async () => {
        await window.deleteMatchFromDatabase(matchId);
        window.closeMatchModal();
        window.closeMatchInfo();
    });
};

window.saveMatch = async function(event) {
    event.preventDefault();

    const matchId = document.getElementById('editMatchId').value || null;
    const existingMatch = matchId ? (window.activeMatches || []).find(m => m.id === matchId) : null;
    const date = document.getElementById('matchDate').value.trim();
    const opponent = document.getElementById('opponent').value.trim();
    const pitch = document.getElementById('pitch').value.trim();

    if (!date) {
        alert('Du må velge dato for kampen.');
        return;
    }
    if (!opponent) {
        alert('Du må fylle inn motstander.');
        return;
    }

    const matchData = {
        ...(existingMatch || {}),
        id: matchId || crypto.randomUUID(),
        date,
        time: document.getElementById('matchTime').value.trim(),
        opponent,
        pitch,
        matchType: document.getElementById('matchType').value,
        matchGroup: window.getPrimaryTeamName(),
        venue: document.getElementById('matchVenue').value.trim(),
        result: document.getElementById('result').value.trim()
    };

    const decidedByPenalties = document.getElementById('match-decided-by-penalties')?.checked;
    const penaltyBsk = parseInt(document.getElementById('match-penalty-bsk')?.value, 10);
    const penaltyOpponent = parseInt(document.getElementById('match-penalty-opponent')?.value, 10);

    if (matchData.matchType === 'Cup' && decidedByPenalties && !Number.isNaN(penaltyBsk) && !Number.isNaN(penaltyOpponent)) {
        matchData.penaltyResult = buildMatchResultString(penaltyBsk, penaltyOpponent);
    } else {
        delete matchData.penaltyResult;
    }

    try {
        await window.saveMatchToDatabase(matchData);
    } catch (error) {
        console.error(error);
        alert(error.message);
        return;
    }

    window.closeMatchModal();
    window.closeMatchInfo();
};

window.saveMatchSummaryNotes = async function(matchId, sourceElement) {
    const match = (window.activeMatches || []).find(m => m.id === matchId);
    if (!match) return;

    const root = sourceElement && typeof sourceElement.closest === 'function'
        ? sourceElement.closest('[data-match-notes-form]')
        : null;
    const panel = (root && typeof root.closest === 'function'
        ? root.closest('.match-coach-notes-panel, [data-match-panel="trenernotater"]')
        : null)
        || document.querySelector('.match-coach-notes-panel, [data-match-panel="trenernotater"]');
    const statusEl = (panel && panel.querySelector('[data-notes-save-state]'))
        || document.querySelector('[data-notes-save-state]');
    const positiveInput = root
        ? root.querySelector('[data-match-note-positive]')
        : document.querySelector(`textarea[data-match-note-positive="${matchId}"]`);
    const challengeInput = root
        ? root.querySelector('[data-match-note-challenge]')
        : document.querySelector(`textarea[data-match-note-challenge="${matchId}"]`);

    match.notes = {
        ...(match.notes || {}),
        positive: positiveInput ? positiveInput.value.trim() : (match.notes?.positive || ''),
        challenge: challengeInput ? challengeInput.value.trim() : (match.notes?.challenge || '')
    };

    const whichField = sourceElement?.matches?.('[data-match-note-challenge]')
        ? 'Utfordringer'
        : (sourceElement?.matches?.('[data-match-note-positive]') ? 'Positivt' : 'Notater');

    try {
        if (statusEl) {
            setMatchDetailFeedback(statusEl, 'Lagrer…', 'pending');
        }
        if (typeof window.saveMatchToDatabase === 'function') {
            await window.saveMatchToDatabase(match);
        }
        if (statusEl) {
            setMatchDetailFeedback(statusEl, `${whichField} lagret`, 'success', 2800);
        }
        const teaser = panel?.querySelector('.match-game-card-teaser');
        if (teaser) {
            teaser.textContent = getMatchCoachNotesPanelTeaserText(match);
        }
    } catch (error) {
        console.error(error);
        if (statusEl) {
            setMatchDetailFeedback(statusEl, error.message || 'Kunne ikke lagre notater', 'error', 6000);
        }
    }
};

window.saveMatchGamePlanNotes = async function(matchId, sourceElement) {
    const match = (window.activeMatches || []).find(m => m.id === matchId);
    if (!match) return;

    window.pendingMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchGamePlanTab = 'kampplan';

    const root = sourceElement && typeof sourceElement.closest === 'function'
        ? sourceElement.closest('[data-match-kampplan-notes-form]')
        : document.querySelector(`[data-match-kampplan-notes-form="${matchId}"]`);
    const notesInput = root?.querySelector('[data-match-kampplan-notes]')
        || document.querySelector(`textarea[data-match-kampplan-notes="${matchId}"]`);
    const templateSelect = root?.querySelector('[data-match-kampplan-template]');

    const nextNotes = notesInput ? notesInput.value : (match.kampplanNotes || '');
    const nextTemplateId = templateSelect?.value || match.kampplanTemplateId || '';
    if (
        nextNotes === getMatchGamePlanNotesText(match)
        && nextTemplateId === (match.kampplanTemplateId || '')
    ) {
        return;
    }

    match.kampplanNotes = nextNotes;
    match.kampplanTemplateId = nextTemplateId || '';

    try {
        if (typeof window.saveMatchToDatabase === 'function') {
            await window.saveMatchToDatabase(match);
        }
        syncMatchKampplanPanelTeaser(match);
        setMatchDetailFeedback('[data-kampplan-feedback]', 'Kampplan lagret', 'success', 2500);
    } catch (error) {
        console.error('Kunne ikke lagre kampplan', error);
        setMatchDetailFeedback('[data-kampplan-feedback]', error.message || 'Kunne ikke lagre kampplan', 'error', 6000);
    }
};

window.clearMatchGamePlanNotes = function(matchId) {
    const match = (window.activeMatches || []).find(m => m.id === matchId);
    if (!match) return;

    const root = document.querySelector(`[data-match-kampplan-notes-form="${matchId}"]`);
    const notesInput = root?.querySelector('[data-match-kampplan-notes]');
    const titleInput = root?.querySelector('[data-match-kampplan-template-title]');
    const templateSelect = root?.querySelector('[data-match-kampplan-template]');
    const deleteBtn = root?.querySelector('[data-match-kampplan-delete-template]');

    const hasContent = Boolean(
        String(notesInput?.value || getMatchGamePlanNotesText(match) || '').trim()
        || String(titleInput?.value || '').trim()
        || String(templateSelect?.value || match.kampplanTemplateId || '').trim()
    );

    if (!hasContent) {
        setMatchDetailFeedback('[data-kampplan-feedback]', 'Feltene er allerede tomme', 'pending', 2500);
        return;
    }

    const doClear = async () => {
        window.pendingMatchDetailsOpenPanel = 'kampplan';
        window.activeMatchDetailsOpenPanel = 'kampplan';
        window.activeMatchGamePlanTab = 'kampplan';

        if (notesInput) notesInput.value = '';
        if (titleInput) titleInput.value = '';
        if (templateSelect) {
            templateSelect.value = '';
            refreshMatchGamePlanNotesTemplateSelect(matchId, '');
        }
        if (deleteBtn) {
            deleteBtn.hidden = true;
            deleteBtn.classList.add('is-hidden');
        }

        match.kampplanNotes = '';
        match.kampplanTemplateId = '';
        if (match.notes && typeof match.notes === 'object') {
            match.notes = { ...match.notes, kampplan: '' };
        }

        try {
            if (typeof window.saveMatchToDatabase === 'function') {
                await window.saveMatchToDatabase(match);
            }
            syncMatchKampplanPanelTeaser(match);
            setMatchDetailFeedback('[data-kampplan-feedback]', 'Notater tømt', 'success', 2500);
        } catch (error) {
            console.error('Kunne ikke tømme kampplan-notater', error);
            setMatchDetailFeedback('[data-kampplan-feedback]', error.message || 'Kunne ikke tømme notater', 'error', 6000);
        }
    };

    if (typeof window.customConfirm === 'function') {
        window.customConfirm(
            'Tøm notater?',
            'Vil du blanke ut notatfeltet og malvalg for denne kampen? Lagrede maler slettes ikke.',
            doClear
        );
        return;
    }

    doClear();
};

window.applyMatchGamePlanTemplate = async function(matchId, templateId) {
    const match = (window.activeMatches || []).find(m => m.id === matchId);
    if (!match) return;

    window.pendingMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchGamePlanTab = 'kampplan';

    const root = document.querySelector(`[data-match-kampplan-notes-form="${matchId}"]`);
    const notesInput = root?.querySelector('[data-match-kampplan-notes]');
    const titleInput = root?.querySelector('[data-match-kampplan-template-title]');
    const deleteBtn = root?.querySelector('[data-match-kampplan-delete-template]');
    const template = getMatchGamePlanTemplateById(templateId);

    if (!templateId || !template) {
        match.kampplanTemplateId = '';
        if (titleInput) titleInput.value = '';
        if (deleteBtn) {
            deleteBtn.hidden = true;
            deleteBtn.classList.add('is-hidden');
        }
        try {
            if (typeof window.saveMatchToDatabase === 'function') {
                await window.saveMatchToDatabase(match);
            }
        } catch (error) {
            console.error('Kunne ikke oppdatere kampplan-mal', error);
        }
        return;
    }

    if (notesInput) notesInput.value = template.text;
    if (titleInput) titleInput.value = template.title;
    if (deleteBtn) {
        deleteBtn.hidden = false;
        deleteBtn.classList.remove('is-hidden');
    }

    match.kampplanNotes = template.text;
    match.kampplanTemplateId = template.id;

    try {
        if (typeof window.saveMatchToDatabase === 'function') {
            await window.saveMatchToDatabase(match);
        }
        syncMatchKampplanPanelTeaser(match);
        setMatchDetailFeedback('[data-kampplan-feedback]', `Hentet mal: ${template.title}`, 'success', 2500);
    } catch (error) {
        console.error('Kunne ikke hente kampplan-mal', error);
        setMatchDetailFeedback('[data-kampplan-feedback]', error.message || 'Kunne ikke hente mal', 'error', 6000);
    }
};

window.saveMatchGamePlanTemplate = async function(matchId) {
    const match = (window.activeMatches || []).find(m => m.id === matchId);
    if (!match) return;

    window.pendingMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchGamePlanTab = 'kampplan';

    const root = document.querySelector(`[data-match-kampplan-notes-form="${matchId}"]`);
    const notesInput = root?.querySelector('[data-match-kampplan-notes]');
    const titleInput = root?.querySelector('[data-match-kampplan-template-title]');
    const templateSelect = root?.querySelector('[data-match-kampplan-template]');
    const deleteBtn = root?.querySelector('[data-match-kampplan-delete-template]');

    const title = String(titleInput?.value || '').trim();
    const text = String(notesInput?.value || '').trim();
    const selectedId = String(templateSelect?.value || match.kampplanTemplateId || '').trim();

    if (!title) {
        setMatchDetailFeedback('[data-kampplan-feedback]', 'Skriv et malnavn før du lagrer.', 'error', 5000);
        titleInput?.focus();
        return;
    }

    if (!text) {
        setMatchDetailFeedback('[data-kampplan-feedback]', 'Skriv kampplan-tekst før du lagrer malen.', 'error', 5000);
        notesInput?.focus();
        return;
    }

    const template = {
        id: selectedId || crypto.randomUUID(),
        title,
        text,
        updatedAt: new Date().toISOString()
    };

    try {
        await upsertMatchGamePlanTemplate(template);
        match.kampplanNotes = text;
        match.kampplanTemplateId = template.id;
        if (typeof window.saveMatchToDatabase === 'function') {
            await window.saveMatchToDatabase(match);
        }
        refreshMatchGamePlanNotesTemplateSelect(matchId, template.id);
        if (deleteBtn) {
            deleteBtn.hidden = false;
            deleteBtn.classList.remove('is-hidden');
        }
        setMatchDetailFeedback('[data-kampplan-feedback]', `Mal lagret: ${template.title}`, 'success', 3000);
    } catch (error) {
        console.error('Kunne ikke lagre kampplan-mal', error);
        setMatchDetailFeedback('[data-kampplan-feedback]', error.message || 'Kunne ikke lagre mal', 'error', 6000);
    }
};

window.deleteMatchGamePlanTemplatePrompt = function(matchId) {
    const match = (window.activeMatches || []).find(m => m.id === matchId);
    if (!match) return;

    const root = document.querySelector(`[data-match-kampplan-notes-form="${matchId}"]`);
    const templateSelect = root?.querySelector('[data-match-kampplan-template]');
    const templateId = String(templateSelect?.value || match.kampplanTemplateId || '').trim();
    const template = getMatchGamePlanTemplateById(templateId);
    if (!template) {
        setMatchDetailFeedback('[data-kampplan-feedback]', 'Ingen mal er valgt.', 'error', 4000);
        return;
    }

    const doDelete = async () => {
        window.pendingMatchDetailsOpenPanel = 'kampplan';
        window.activeMatchDetailsOpenPanel = 'kampplan';
        window.activeMatchGamePlanTab = 'kampplan';

        try {
            await deleteMatchGamePlanTemplate(template.id);
            if (match.kampplanTemplateId === template.id) {
                match.kampplanTemplateId = '';
                if (typeof window.saveMatchToDatabase === 'function') {
                    await window.saveMatchToDatabase(match);
                }
            }
            refreshMatchGamePlanNotesTemplateSelect(matchId, '');
            const titleInput = root?.querySelector('[data-match-kampplan-template-title]');
            const deleteBtn = root?.querySelector('[data-match-kampplan-delete-template]');
            if (titleInput) titleInput.value = '';
            if (deleteBtn) {
                deleteBtn.hidden = true;
                deleteBtn.classList.add('is-hidden');
            }
            setMatchDetailFeedback('[data-kampplan-feedback]', `Mal slettet: ${template.title}`, 'success', 3000);
        } catch (error) {
            console.error('Kunne ikke slette kampplan-mal', error);
            setMatchDetailFeedback('[data-kampplan-feedback]', error.message || 'Kunne ikke slette mal', 'error', 6000);
        }
    };

    if (typeof window.customConfirm === 'function') {
        window.customConfirm(
            'Slette mal?',
            `Vil du slette malen «${template.title}»? Teksten på denne kampen beholdes.`,
            doDelete
        );
        return;
    }

    doDelete();
};

window.autosizeMatchCoachNoteField = function(el) {
    if (!el || el.tagName !== 'TEXTAREA') return;
    el.style.height = '0px';
    el.style.height = `${Math.max(el.scrollHeight, 1)}px`;
};

window.autosizeMatchCoachNotesFields = function(root = document) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    root.querySelectorAll('textarea[data-match-note-positive], textarea[data-match-note-challenge]')
        .forEach((el) => window.autosizeMatchCoachNoteField(el));
};

window.buildMatchCoachNotesFieldsHtml = function(match) {
    if (!match || !match.id) return '';

    const matchId = escapeMatchHtml(match.id);
    const matchIdJs = escapeMatchJsString(match.id);
    const positiveNote = escapeMatchHtml(match.notes?.positive || '');
    const challengeNote = escapeMatchHtml(match.notes?.challenge || '');

    return `
        <div class="match-coach-notes-fields" data-match-notes-form="${matchId}">
            <div class="match-coach-notes-field-frame" data-notes-emblem="positive">
                <span class="match-coach-notes-frame-emblem" aria-hidden="true">Positivt</span>
                <textarea
                    rows="2"
                    data-match-note-positive="${matchId}"
                    placeholder="Hva fungerte bra i denne kampen?"
                    oninput="window.autosizeMatchCoachNoteField(this)"
                    onblur="saveMatchSummaryNotes('${matchIdJs}', this)"
                    class="portal-field portal-textarea-sm match-coach-notes-field"
                    aria-label="Positivt"
                >${positiveNote}</textarea>
            </div>
            <div class="match-coach-notes-field-frame" data-notes-emblem="challenge">
                <span class="match-coach-notes-frame-emblem" aria-hidden="true">Utfordringer</span>
                <textarea
                    rows="2"
                    data-match-note-challenge="${matchId}"
                    placeholder="Hva må vi forbedre eller følge opp?"
                    oninput="window.autosizeMatchCoachNoteField(this)"
                    onblur="saveMatchSummaryNotes('${matchIdJs}', this)"
                    class="portal-field portal-textarea-sm match-coach-notes-field"
                    aria-label="Utfordringer"
                >${challengeNote}</textarea>
            </div>
        </div>
    `;
};

window.promptDeleteMatch = function(id) {
    window.customConfirm("Slette kamp?", "Er du sikker på at du ønsker å slette denne kampen permanent fra terminlisten?", async () => {
        await window.deleteMatchFromDatabase(id);
        window.closeMatchInfo();
        if (typeof window.renderCalendar === 'function') window.renderCalendar();
        if (typeof window.updateDailySchedule === 'function') window.updateDailySchedule();
    });
};

function getPortalMainScrollHost() {
    return document.querySelector('.portal-main-shell');
}

function restorePortalMainScroll(scrollTop) {
    const host = getPortalMainScrollHost();
    if (!host || scrollTop == null) return;
    host.scrollTop = scrollTop;
    requestAnimationFrame(() => {
        host.scrollTop = scrollTop;
    });
}

window.showMatchSummaryMostMinutesPopup = function(triggerEl) {
    const modal = document.getElementById('matchSummaryPlayersModal');
    const titleEl = document.getElementById('matchSummaryPlayersTitle');
    const listEl = document.getElementById('matchSummaryPlayersList');
    if (!modal || !titleEl || !listEl) return;

    let names = [];
    try {
        names = JSON.parse(decodeURIComponent(triggerEl?.dataset?.names || '%5B%5D'));
    } catch (error) {
        names = [];
    }
    if (!Array.isArray(names)) names = [];

    const minutes = Math.max(0, Math.floor(Number(triggerEl?.dataset?.minutes) || 0));
    titleEl.textContent = minutes > 0
        ? `Mest spilletid · ${minutes}'`
        : 'Mest spilletid';

    listEl.innerHTML = names.length
        ? names.map(name => `<li>${escapeMatchHtml(name)}</li>`).join('')
        : '<li>Ingen spillere</li>';

    modal.classList.remove('hidden');
    modal.classList.add('flex');
};

window.closeMatchSummaryMostMinutesPopup = function() {
    const modal = document.getElementById('matchSummaryPlayersModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
};

let matchSummaryPanelActiveView = 'kampen';

window.getMatchSummaryPanelView = function() {
    return 'kampen';
};

window.setMatchSummaryPanelView = function() {
    matchSummaryPanelActiveView = 'kampen';
};

window.buildMatchSummaryBodyHtml = function(match) {
    if (!match) return '';
    if (typeof window.buildMatchSummaryStatsFromMatch === 'function'
        && typeof window.buildKampstatsMatchSummaryHtml === 'function') {
        const summary = window.buildMatchSummaryStatsFromMatch(match);
        const html = window.buildKampstatsMatchSummaryHtml(match, summary.stats, {
            ...summary,
            embedInPanel: true
        });
        if (html) return html;
    }
    return `
        <div class="stats-kamp-summary is-embedded">
            <p class="stats-kamp-summary-story">Kampen er ferdigspilt. Fyll inn Spillerbørs og spilletid for en rikere oppsummering.</p>
        </div>
    `;
};

window.ensureMatchSummaryPanelContent = function(panelOrMatchId) {
    const panel = panelOrMatchId?.classList?.contains?.('match-summary-panel')
        ? panelOrMatchId
        : document.querySelector('#kampdetaljer-info [data-match-panel="kampoppsummering"]');
    if (!panel) return false;
    const body = panel.querySelector('.match-summary-body');
    const pending = body?.querySelector('[data-match-summary-pending]');
    if (!body || !pending) return false;

    const matchId = String(pending.getAttribute('data-match-summary-pending') || panelOrMatchId || '');
    const match = (window.activeMatches || []).find((item) => String(item.id) === matchId);
    if (!match || typeof window.buildMatchSummaryBodyHtml !== 'function') return false;

    body.innerHTML = window.buildMatchSummaryBodyHtml(match);
    return true;
};

window.buildMatchSummaryPanelHtml = function(match, isOpen = false) {
    if (!match) return '';

    const matchId = String(match.id || '');
    const summaryBody = isOpen && typeof window.buildMatchSummaryBodyHtml === 'function'
        ? window.buildMatchSummaryBodyHtml(match)
        : `
            <div
                class="stats-kamp-summary is-embedded"
                data-match-summary-pending="${escapeMatchHtml(matchId)}"
                aria-hidden="true"
            ></div>
        `;

    return `
        <section class="match-summary-panel match-collapsible-panel is-game-card ${isOpen ? '' : 'is-collapsed'}" data-match-panel="kampoppsummering">
            <div
                class="match-bench-action-row match-bench-topline match-summary-topline"
                onclick="window.onMatchPanelToplineClick(event)"
                role="button"
                tabindex="0"
                aria-expanded="${isOpen ? 'true' : 'false'}"
                aria-label="${isOpen ? 'Skjul oppsummering' : 'Vis oppsummering'}"
                data-show-label="Vis oppsummering"
                data-hide-label="Skjul oppsummering"
                onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.onMatchPanelToplineClick(event);}"
            >
                <div class="match-bench-heading">
                    <span class="match-game-card-icon match-summary-mark" aria-hidden="true"></span>
                    <div class="match-bench-heading-copy">
                        <h3>Oppsummering</h3>
                        ${buildMatchGameCardTeaserHtml(getMatchSummaryPanelTeaserText(match))}
                    </div>
                </div>
            </div>
            <div class="match-collapsible-content">
                <div class="match-summary-body">
                    ${summaryBody}
                </div>
            </div>
        </section>
    `;
};

window.showMatchDetails = function(id) {
    const stayOnDetails = window.currentTab === 'kampdetaljer';
    const savedScrollTop = stayOnDetails ? (getPortalMainScrollHost()?.scrollTop || 0) : null;

    activeDetailsId = id;
    window.activeDetailsId = id;

    const match = (window.activeMatches || []).find(m => m.id === id);
    if (!match) return;
    resetMatchGamePlanDraft(match);

    const container = document.getElementById('kampdetaljer-info');
    bindMatchListEvents();
    ensureMatchGamePlanFormationMenuEventsBound();
    const benchPlayersHtml = buildMatchDetailSquadListHtml(match);
    const pendingAttendanceFeedback = window._pendingAttendanceFeedback;
    const openForAttendanceFeedback = Boolean(
        pendingAttendanceFeedback?.isMatch && pendingAttendanceFeedback.recordId === id
    );
    if (window.matchDetailPairPanelMatchId !== id) {
        window.matchDetailPairPanelState = { kamptropp: false, oppstilling: false };
        window.matchDetailPairPanelMatchId = id;
        if (!openForAttendanceFeedback && !window.pendingMatchDetailsOpenPanel) {
            applyMatchDetailsDefaultOpenState(match);
        }
    }
    const openPanel = openForAttendanceFeedback
        ? 'kamptropp'
        : (window.pendingMatchDetailsOpenPanel || window.activeMatchDetailsOpenPanel || '');
    const exclusiveOpen = openPanel === 'kampplan'
        || openPanel === 'trenernotater'
        || openPanel === 'bytter'
        || openPanel === 'spillerbors'
        || openPanel === 'motstanderinfo'
        || openPanel === 'kampoppsummering';
    window.matchDetailPairPanelState = window.matchDetailPairPanelState || { kamptropp: false, oppstilling: false };
    const pairState = window.matchDetailPairPanelState;
    if (openForAttendanceFeedback) {
        pairState.kamptropp = true;
        pairState.oppstilling = false;
    } else if (openPanel === 'oppstilling') {
        pairState.oppstilling = true;
        pairState.kamptropp = false;
    } else if (openPanel === 'kamptropp') {
        pairState.kamptropp = true;
        pairState.oppstilling = false;
    }
    const isSquadPanelOpen = !exclusiveOpen && pairState.kamptropp === true;
    const isLineupPanelOpen = !exclusiveOpen && pairState.oppstilling === true;
    const isGamePlanOpen = openPanel === 'kampplan';
    const isCoachNotesOpen = openPanel === 'trenernotater';
    const isSubsPanelOpen = openPanel === 'bytter';
    const isStatsOpen = openPanel === 'spillerbors';
    const isOpponentInfoOpen = openPanel === 'motstanderinfo';
    const isMatchFinished = Boolean(match.result && String(match.result).includes('-'));
    const isSummaryOpen = openPanel === 'kampoppsummering';
    const matchSummaryPanelHtml = isMatchFinished
        ? buildMatchSummaryPanelHtml(match, isSummaryOpen)
        : '';
    const opponentRecord = getOpponentHistoryRecord(getOpponentRecordMatches(match));
    const opponentInfoBadgeLabel = String(opponentRecord.wins + opponentRecord.draws + opponentRecord.losses);
    window.pendingMatchDetailsOpenPanel = null;
    window.activeMatchDetailsOpenPanel = openPanel;
    const matchSquadPanelHtml = `
        <div class="match-detail-squad-section ${getMatchGamePlanOverlayStateClasses(match).join(' ')}">
            <section class="match-bench-panel match-collapsible-panel is-game-card is-game-card-work ${isSquadPanelOpen ? '' : 'is-collapsed'}" data-match-panel="kamptropp">
                <div
                    class="match-bench-action-row match-bench-topline"
                    onclick="window.onMatchPanelToplineClick(event)"
                    role="button"
                    tabindex="0"
                    aria-expanded="${isSquadPanelOpen ? 'true' : 'false'}"
                    aria-label="${isSquadPanelOpen ? 'Skjul kamptropp' : 'Vis kamptropp'}"
                    data-show-label="Vis kamptropp"
                    data-hide-label="Skjul kamptropp"
                    onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.onMatchPanelToplineClick(event);}"
                >
                    <div class="match-bench-heading">
                        <span class="match-game-card-icon match-squad-mark" aria-hidden="true">
                            <i class="fa-solid fa-users"></i>
                        </span>
                        <div class="match-bench-heading-copy">
                            <h3>Kamptropp</h3>
                            ${buildMatchGameCardTeaserHtml(getMatchKamptroppPanelTeaserText(match))}
                        </div>
                    </div>
                    ${buildMatchKamptroppStatusTotalHtml(match)}
                </div>
                <div class="match-collapsible-content">
                    <p class="match-inline-status match-attendance-save-state" data-attendance-save-state aria-live="polite" hidden></p>
                    <div class="match-detail-squad-body">
                        <div class="match-detail-squad-players match-detail-squad-zone">
                            <div class="match-detail-squad-overlay-toolbar">
                                ${buildMatchGamePlanSquadOverlaySegmentHtml(match)}
                            </div>
                            <div class="match-bench-list match-detail-squad-list">
                                ${benchPlayersHtml}
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            <section class="match-bench-panel match-collapsible-panel is-game-card is-game-card-work ${isLineupPanelOpen ? '' : 'is-collapsed'}" data-match-panel="oppstilling">
                <div
                    class="match-bench-action-row match-bench-topline"
                    onclick="window.onMatchPanelToplineClick(event)"
                    role="button"
                    tabindex="0"
                    aria-expanded="${isLineupPanelOpen ? 'true' : 'false'}"
                    aria-label="${isLineupPanelOpen ? 'Skjul lagoppstilling' : 'Vis lagoppstilling'}"
                    data-show-label="Vis lagoppstilling"
                    data-hide-label="Skjul lagoppstilling"
                    onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.onMatchPanelToplineClick(event);}"
                >
                    <div class="match-bench-heading">
                        <span class="match-game-card-icon match-lineup-mark" aria-hidden="true">
                            <i class="fa-solid fa-chess-board"></i>
                        </span>
                        <div class="match-bench-heading-copy">
                            <h3>Lagoppstilling</h3>
                            ${buildMatchGameCardTeaserHtml(getMatchLineupPanelTeaserText(match))}
                        </div>
                    </div>
                    ${buildMatchGamePlanSamspillInfoButtonHtml()}
                </div>
                <div class="match-collapsible-content">
                    <div class="match-detail-squad-lineup match-detail-squad-zone" aria-label="Lagoppstilling">
                        ${buildMatchGamePlanStarter11Html(match, 'match-detail-lineup-pitch-wrap')}
                    </div>
                </div>
            </section>
        </div>
    `;
    let gamePlanHtml = '';
    try {
        gamePlanHtml = buildMatchGamePlanHtml(match);
    } catch (error) {
        console.error('Kunne ikke rendere kampplan', error);
        gamePlanHtml = `
            <div class="match-game-plan-empty">
                <i class="fa-solid fa-triangle-exclamation"></i>
                <span>Kampplanen kunne ikke vises akkurat nå.</span>
            </div>
        `;
    }

    container.innerHTML = `
        <div class="match-detail-page">
        ${buildMatchDetailCardHtml(match, { showWatermark: true, backOnClick: false, showHeroNav: true })}

        ${matchSummaryPanelHtml}

        ${buildMatchPhaseHeadingHtml('before')}

        ${matchSquadPanelHtml}

        <section class="match-game-plan-panel match-collapsible-panel is-game-card is-game-card-work ${isGamePlanOpen ? '' : 'is-collapsed'}" data-match-panel="kampplan">
            <div
                class="match-bench-action-row match-bench-topline match-game-plan-topline"
                onclick="window.onMatchPanelToplineClick(event)"
                role="button"
                tabindex="0"
                aria-expanded="${isGamePlanOpen ? 'true' : 'false'}"
                aria-label="${isGamePlanOpen ? 'Skjul kampplan' : 'Vis kampplan'}"
                data-show-label="Vis kampplan"
                data-hide-label="Skjul kampplan"
                onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.onMatchPanelToplineClick(event);}"
            >
                <div class="match-bench-heading">
                    <span class="match-game-card-icon match-game-plan-mark" aria-hidden="true">
                        <i class="fa-solid fa-clipboard-list"></i>
                    </span>
                    <div class="match-bench-heading-copy">
                        <h3>Kampplan</h3>
                        ${buildMatchGameCardTeaserHtml(getMatchKampplanPanelTeaserText(match))}
                    </div>
                </div>
            </div>
            <div class="match-collapsible-content">
                <div class="match-game-plan-body">
                    <p class="match-inline-status match-kampplan-feedback" data-kampplan-feedback aria-live="polite" hidden></p>
                    ${gamePlanHtml}
                </div>
            </div>
        </section>

        ${buildMatchPhaseHeadingHtml('after')}

        <section class="match-stats-panel match-collapsible-panel is-game-card is-game-card-work ${isStatsOpen ? '' : 'is-collapsed'}" data-match-panel="spillerbors">
            <div
                class="match-bench-action-row match-bench-topline match-stats-topline"
                onclick="window.onMatchPanelToplineClick(event)"
                role="button"
                tabindex="0"
                aria-expanded="${isStatsOpen ? 'true' : 'false'}"
                aria-label="${isStatsOpen ? 'Skjul spillerbørs' : 'Vis spillerbørs'}"
                data-show-label="Vis spillerbørs"
                data-hide-label="Skjul spillerbørs"
                onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.onMatchPanelToplineClick(event);}"
            >
                <div class="match-bench-heading">
                    <span class="match-game-card-icon match-stats-star-mark" aria-hidden="true"></span>
                    <div class="match-bench-heading-copy">
                        <h3>Spillerbørs</h3>
                        ${buildMatchGameCardTeaserHtml(getMatchSpillerborsPanelTeaserText(match))}
                    </div>
                </div>
            </div>
            <div class="match-collapsible-content">
                <div class="match-stats-body">
                    ${buildMatchStatsResultBarHtml(match)}
                    <p class="match-inline-status match-stats-save-state" data-stats-save-state aria-live="polite" hidden></p>
                    <div class="match-stats-squad-toolbar match-subs-view-toolbar" data-stats-squad-toolbar data-no-swipe>
                        <div class="match-subs-section-heading match-subs-playing-time-heading match-subs-view-heading">
                            <span data-stats-squad-heading><span data-stats-squad-label>Alle</span><span data-filter-count-active>0</span></span>
                            <span class="match-stats-squad-snitt" data-stats-squad-snitt hidden></span>
                        </div>
                        <div class="match-subs-view-tabs" role="tablist" aria-label="Filtrer tropp">
                            <button
                                type="button"
                                class="blknapp match-subs-view-tab is-icon is-active"
                                data-match-stat-action="squad-filter"
                                data-filter="ALL"
                                role="tab"
                                aria-selected="true"
                                aria-label="Alle"
                                title="Alle"
                            ><i class="fa-solid fa-users" aria-hidden="true"></i></button>
                            <button
                                type="button"
                                class="blknapp match-subs-view-tab is-icon"
                                data-match-stat-action="squad-filter"
                                data-filter="START"
                                role="tab"
                                aria-selected="false"
                                aria-label="Startere"
                                title="Startere"
                            ><span class="match-stats-squad-tab-xi" aria-hidden="true">11</span></button>
                            <button
                                type="button"
                                class="blknapp match-subs-view-tab is-icon"
                                data-match-stat-action="squad-filter"
                                data-filter="BENCH"
                                role="tab"
                                aria-selected="false"
                                aria-label="Benk"
                                title="Benk"
                            ><span class="blknapp-stack" aria-hidden="true"><span>BE</span><span>NK</span></span></button>
                        </div>
                    </div>
                    <div id="kampdetaljer-spillerbors" class="match-stats-list">
                    </div>
                </div>
            </div>
            <div class="match-stats-mobile-close-bar">
                <button
                    type="button"
                    onclick="savePlayerMatchStats()"
                    class="blknapp is-icon match-stats-save-btn"
                    title="Lagre Spillerbørs"
                    aria-label="Lagre Spillerbørs"
                >
                    <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i>
                </button>
            </div>
        </section>

        <section class="match-coach-notes-panel match-collapsible-panel is-game-card is-game-card-secondary ${isCoachNotesOpen ? '' : 'is-collapsed'}" data-match-panel="trenernotater">
            <div
                class="match-bench-action-row match-bench-topline match-coach-notes-topline"
                onclick="window.onMatchPanelToplineClick(event)"
                role="button"
                tabindex="0"
                aria-expanded="${isCoachNotesOpen ? 'true' : 'false'}"
                aria-label="${isCoachNotesOpen ? 'Skjul trenernotater' : 'Vis trenernotater'}"
                data-show-label="Vis trenernotater"
                data-hide-label="Skjul trenernotater"
                onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.onMatchPanelToplineClick(event);}"
            >
                <div class="match-bench-heading">
                    <span class="match-game-card-icon match-coach-notes-mark" aria-hidden="true"></span>
                    <div class="match-bench-heading-copy">
                        <h3>Trenernotater</h3>
                        ${buildMatchGameCardTeaserHtml(getMatchCoachNotesPanelTeaserText(match))}
                    </div>
                </div>
            </div>
            <div class="match-collapsible-content">
                <div class="match-coach-notes-body">
                    ${typeof window.buildMatchCoachNotesFieldsHtml === 'function' ? window.buildMatchCoachNotesFieldsHtml(match) : ''}
                </div>
                <div class="match-coach-notes-footer">
                    <p class="match-inline-status match-coach-notes-save-state" data-notes-save-state aria-live="polite" hidden></p>
                </div>
            </div>
        </section>

        <section class="match-subs-panel match-collapsible-panel is-game-card is-game-card-secondary ${isSubsPanelOpen ? '' : 'is-collapsed'}" data-match-panel="bytter">
            <div
                class="match-bench-action-row match-bench-topline match-subs-topline"
                onclick="window.onMatchPanelToplineClick(event)"
                role="button"
                tabindex="0"
                aria-expanded="${isSubsPanelOpen ? 'true' : 'false'}"
                aria-label="${isSubsPanelOpen ? 'Skjul banetid' : 'Vis banetid'}"
                data-show-label="Vis banetid"
                data-hide-label="Skjul banetid"
                onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.onMatchPanelToplineClick(event);}"
            >
                <div class="match-bench-heading">
                    <span class="match-game-card-icon match-subs-playing-time-mark" aria-hidden="true"></span>
                    <div class="match-bench-heading-copy">
                        <h3>Banetid</h3>
                        ${buildMatchGameCardTeaserHtml(getMatchBanetidPanelTeaserText(match))}
                    </div>
                </div>
            </div>
            <div class="match-collapsible-content">
                <div class="match-subs-panel-body" id="kampdetaljer-bytter">
                    ${buildMatchSubsPanelBodyHtml(match)}
                </div>
            </div>
        </section>

        ${buildMatchPhaseHeadingHtml('more')}
        <section class="match-opponent-info-panel match-collapsible-panel is-game-card is-game-card-secondary ${isOpponentInfoOpen ? '' : 'is-collapsed'}" data-match-panel="motstanderinfo">
            <div
                class="match-bench-action-row match-bench-topline match-opponent-info-topline"
                onclick="window.onMatchPanelToplineClick(event)"
                role="button"
                tabindex="0"
                aria-expanded="${isOpponentInfoOpen ? 'true' : 'false'}"
                aria-label="${isOpponentInfoOpen ? 'Skjul motstanderinfo' : 'Vis motstanderinfo'}"
                data-show-label="Vis motstanderinfo"
                data-hide-label="Skjul motstanderinfo"
                onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.onMatchPanelToplineClick(event);}"
            >
                <div class="match-bench-heading">
                    <span class="match-game-card-icon match-opponent-info-mark" aria-hidden="true"></span>
                    <div class="match-bench-heading-copy">
                        <h3>Motstanderinfo</h3>
                        ${buildMatchGameCardTeaserHtml(getMatchMotstanderPanelTeaserText(match))}
                    </div>
                    <span class="match-detail-section-badge" aria-label="${escapeMatchHtml(opponentInfoBadgeLabel)} kamper mot ${escapeMatchHtml(match.opponent || 'motstanderen')} totalt">${escapeMatchHtml(opponentInfoBadgeLabel)}</span>
                </div>
            </div>
            <div class="match-collapsible-content">
                <div class="match-opponent-info-body">
                    ${buildMatchOpponentInfoBodyHtml(match)}
                </div>
            </div>
        </section>
        ${buildMatchHeroMobileCloseBarHtml('Lukk kampdetaljer')}
        </div>
    `;

    const backTarget = window.pendingMatchDetailsBackTab
        || (window.currentTab && window.currentTab !== 'kampdetaljer' ? window.currentTab : 'kamper');
    window.pendingMatchDetailsBackTab = null;
    switchTab('kampdetaljer', { backTarget: backTarget || 'kamper' });
    if (stayOnDetails) restorePortalMainScroll(savedScrollTop);
    if (typeof window.syncMatchDetailHeroNavActive === 'function') {
        window.syncMatchDetailHeroNavActive(window.activeMatchDetailsOpenPanel || '');
    }
    /* Mobile mirrors desktop: panels stay in-page (no auto fullscreen focus). */

    requestAnimationFrame(() => {
        if (stayOnDetails) restorePortalMainScroll(savedScrollTop);
        window.initMatchGamePlanScroller();
        window.syncMatchGamePlanScroller();
        removeMatchGamePlanSamspillPanelsDom();
        // Pitch overlays are only needed when Lagoppstilling is open.
        if (isLineupPanelOpen) {
            syncMatchGamePlanLineupOverlayUi(match);
            if (typeof window.drawMatchGamePlanChemistryLines === 'function') {
                window.drawMatchGamePlanChemistryLines(match);
            }
        }
        syncMatchDetailSquadCardSizeToPitch();
        window.autosizeMatchCoachNotesFields(container);
        if (stayOnDetails) restorePortalMainScroll(savedScrollTop);

        // Heavy work after first paint so hero/detail open stays responsive.
        window.setTimeout(() => {
            if (window.activeDetailsId !== match.id) return;
            if (typeof window.renderPlayerRowForm === 'function') {
                window.renderPlayerRowForm(match);
            }
            if (isLineupPanelOpen) {
                syncMatchGamePlanPitchSamspillZoneTotals(match);
            }
        }, 0);

        if (openForAttendanceFeedback) {
            window._pendingAttendanceFeedback = null;
            const message = typeof window.buildAttendanceSaveFeedbackMessage === 'function'
                ? window.buildAttendanceSaveFeedbackMessage(pendingAttendanceFeedback)
                : 'Oppmøte lagret';
            setMatchDetailFeedback('[data-attendance-save-state]', message, 'success', 5000);
        }
    });
};

function getMatchGamePlanSelectablePlayers(match) {
    const listedPlayers = (window.activePlayers || [])
        .filter(player => isPlayerInMatchSeasonSquad(player, match));
    const participantRefs = typeof window.getMatchParticipantRefs === 'function'
        ? window.getMatchParticipantRefs(match)
        : window.getAttendingPlayerRefs(match.attendance);

    if (!participantRefs.length) return [];

    return listedPlayers.filter(player =>
        participantRefs.some(ref => window.playerRefMatches(ref, player))
    );
}

window.renderMatchGamePlanStarterNode = function(match, posId) {
    const coords = matchGamePlanStarterPositions[posId];
    const existingNodes = document.querySelectorAll(`[data-game-plan-node="${posId}"]`);
    if (!coords || !existingNodes.length) return;

    existingNodes.forEach(existingNode => {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = buildMatchGamePlanNodeHtml(match, posId, coords).trim();
        existingNode.replaceWith(wrapper.firstElementChild);
    });
};

window.chooseMatchGamePlanPlayer = async function(matchId, posId, playerId = '') {
    const selectedPlayer = playerId
        ? (window.activePlayers || []).find(player => player.id === playerId)
        : null;

    if (isMatchPlayerSelectSandbox(matchId)) {
        const previousLineup = getMatchPlayerSelectLineup({ id: MATCH_PLAYER_SELECT_SANDBOX_ID });
        const nextLineup = assignMatchGamePlanDraftLineupPlayer(previousLineup, posId, selectedPlayer);
        const affectedPosIds = [
            posId,
            ...getMatchGamePlanDraftLineupPosIdsForPlayer(previousLineup, selectedPlayer),
            ...getMatchGamePlanDraftLineupPosIdsForPlayer(nextLineup, selectedPlayer)
        ];
        if (typeof window.applyTacticalSandboxLineup === 'function') {
            window.applyTacticalSandboxLineup(nextLineup, affectedPosIds);
        }
        closeMatchGamePlanPlayerSelectModal();
        return;
    }

    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match) return;

    const draft = getMatchGamePlanDraft(match);
    const previousLineup = getMatchGamePlanDraftLineup(match);
    draft.lineup = assignMatchGamePlanDraftLineupPlayer(previousLineup, posId, selectedPlayer);
    markMatchGamePlanDraftTouched(match);
    clearMatchGamePlanLineSuggest(match);

    const affectedPosIds = new Set([
        posId,
        ...getMatchGamePlanDraftLineupPosIdsForPlayer(previousLineup, selectedPlayer),
        ...getMatchGamePlanDraftLineupPosIdsForPlayer(draft.lineup, selectedPlayer)
    ]);
    refreshMatchGamePlanLineupAfterChange(match, [...affectedPosIds]);
    closeMatchGamePlanPlayerSelectModal();
};

window.setMatchGamePlanFormation = async function(matchId, formationId) {
    if (!matchGamePlanFormations[formationId]) return;
    if (isMatchPlayerSelectSandbox(matchId)) {
        if (typeof window.setTacticalSandboxFormation === 'function') {
            window.setTacticalSandboxFormation(formationId);
        }
        return;
    }

    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match) return;

    const draft = getMatchGamePlanDraft(match);
    draft.formation = formationId;
    markMatchGamePlanDraftTouched(match);
    pruneMatchGamePlanDraftLineupForFormation(draft, formationId);
    renderMatchGamePlanStarter11Page(match);
    renderMatchGamePlanOffCPage(match);
    renderMatchGamePlanDefCPage(match);
    renderMatchGamePlanRolesPage(match);
    renderMatchGamePlanBenchPage(match);
};

window.clearMatchGamePlanLineup = function(matchId) {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match) return;

    const playerCount = getMatchGamePlanDraftLineupPlayerCount(match);
    if (!playerCount) {
        window._lineupClearArmedMatchId = null;
        if (window._lineupClearArmTimer) {
            clearTimeout(window._lineupClearArmTimer);
            window._lineupClearArmTimer = null;
        }
        return;
    }

    const disarmClear = () => {
        window._lineupClearArmedMatchId = null;
        if (window._lineupClearArmTimer) {
            clearTimeout(window._lineupClearArmTimer);
            window._lineupClearArmTimer = null;
        }
        syncMatchGamePlanLineupSaveState(match);
    };

    /* Første trykk armerer — unngår utilsiktet tømming ved siden av Lagre. */
    if (window._lineupClearArmedMatchId !== matchId) {
        window._lineupClearArmedMatchId = matchId;
        if (window._lineupClearArmTimer) clearTimeout(window._lineupClearArmTimer);
        window._lineupClearArmTimer = setTimeout(disarmClear, 3500);
        syncMatchGamePlanLineupSaveState(match);
        setMatchDetailFeedback(
            '[data-lineup-save-state]',
            'Trykk nullstill igjen for å tømme banen.',
            'pending',
            3500
        );
        return;
    }

    disarmClear();

    const runClear = () => {
        const draft = getMatchGamePlanDraft(match);
        const formationId = getMatchGamePlanDraftFormation(match);
        const emptyLineup = {};
        getMatchGamePlanFormationPositionIds(formationId).forEach(posId => {
            emptyLineup[posId] = null;
        });
        draft.lineup = emptyLineup;
        markMatchGamePlanDraftTouched(match);

        renderMatchGamePlanStarter11Page(match);
        renderMatchGamePlanOffCPage(match);
        renderMatchGamePlanDefCPage(match);
        renderMatchGamePlanRolesPage(match);
        renderMatchGamePlanBenchPage(match);
        setMatchDetailFeedback(
            '[data-lineup-save-state]',
            'Spillere fjernet fra banen. Trykk Lagre for å beholde endringen.',
            'pending'
        );
    };

    if (typeof window.customConfirm === 'function') {
        window.customConfirm(
            'Tøm banen?',
            `Fjerne alle ${playerCount} spillere fra banen? Endringen lagres ikke før du trykker Lagre.`,
            runClear,
            { danger: true, confirmLabel: 'Ja, tøm banen' }
        );
        return;
    }

    runClear();
};

window.completeMatchGamePlanLineup = async function(matchId) {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match) return;

    const draft = getMatchGamePlanDraft(match);
    const draftLineup = getMatchGamePlanDraftLineup(match);
    const draftFormation = getMatchGamePlanDraftFormation(match);
    const selectedCount = getMatchGamePlanDraftPositionIds(match).filter(posId => draftLineup[posId]).length;
    const saveBtn = document.querySelector('.match-detail-lineup-builder .match-game-plan-lineup-save-btn');
    const clearBtn = document.querySelector('.match-detail-lineup-builder .match-game-plan-lineup-clear-btn');
    const savedScrollTop = getPortalMainScrollHost()?.scrollTop || 0;

    if (saveBtn) saveBtn.disabled = true;
    if (clearBtn) clearBtn.disabled = true;
    setMatchDetailFeedback('[data-lineup-save-state]', 'Lagrer lagoppstilling...', 'pending');

    match.lineup = cloneMatchGamePlanLineup(draft.lineup);
    match.lineupRefs = getMatchGamePlanLineupRefs(draft.lineup);
    match.formation = draftFormation;

    try {
        if (typeof window.saveMatchToDatabase === 'function') {
            await window.saveMatchToDatabase(match);
        }
    } catch (error) {
        console.error(error);
        setMatchDetailFeedback('[data-lineup-save-state]', error.message || 'Lagring feilet', 'error');
        if (saveBtn) saveBtn.disabled = false;
        syncMatchGamePlanLineupSaveState(match);
        return;
    }

    resetMatchGamePlanDraft(match);
    renderMatchGamePlanStarter11Page(match);
    renderMatchGamePlanOffCPage(match);
    renderMatchGamePlanDefCPage(match);
    renderMatchGamePlanRolesPage(match);
    renderMatchGamePlanBenchPage(match);
    syncMatchLineupPanelTeaser(match);
    restorePortalMainScroll(savedScrollTop);

    const successMessage = selectedCount === 11
        ? `Lagret i ${getMatchGamePlanFormation(match)}.`
        : selectedCount > 0
            ? `Lagret ${selectedCount} av 11 spillere i ${getMatchGamePlanFormation(match)}.`
            : `Tomt lag lagret i ${getMatchGamePlanFormation(match)}.`;
    setMatchDetailFeedback('[data-lineup-save-state]', successMessage, 'success', 5000);
    if (saveBtn) saveBtn.disabled = false;
};

window.updateMatchGamePlanOffCPlayer = async function(matchId, slot, playerRef = '') {
    await window.updateMatchGamePlanSetPiecePlayer(matchId, 'offc', slot, playerRef);
};

window.syncMatchGamePlanRoleSelectAvatar = function(selectEl) {
    if (!selectEl) return;

    const field = selectEl.closest('.match-game-plan-offc-select-field');
    const avatar = field?.querySelector('[data-role-avatar]');
    if (!field || !avatar) return;

    const match = (window.activeMatches || []).find(item => item.id === window.activeDetailsId);
    const value = selectEl.value || '';
    let player = null;

    if (value && match) {
        player = findMatchGamePlanPlayerById(match, value)
            || Object.values(getMatchGamePlanDraftLineup(match)).find(entry => (
                entry && getMatchGamePlanStarterPlayerValue(entry) === value
            ))
            || getMatchDetailAttendingPlayers(match).find(entry => (
                getMatchGamePlanStarterPlayerValue(entry) === value
            ))
            || null;
    }

    avatar.outerHTML = buildMatchGamePlanRoleSlotAvatarHtml(player);
};

window.updateMatchGamePlanSetPiecePlayer = async function(matchId, planId, slot, playerRef = '') {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match) return;

    const resolvedPlanId = String(planId || '').trim();
    const key = getMatchGamePlanAssignmentStorageKey(resolvedPlanId);
    if (!key) return;

    const slotId = String(slot || '').trim();
    const allowedSlots = new Set(getMatchGamePlanSetPieceSlotIds(resolvedPlanId).map(String));
    if (!slotId || !allowedSlots.has(slotId)) return;

    const nextRef = playerRef || '';
    const nextAssignments = getMatchGamePlanSetPieceAssignments(match, resolvedPlanId);
    let movedFromSlot = '';
    // OffC/DefC: one player per plan. Roller: same player can hold several roles.
    const allowMultipleSlots = resolvedPlanId === 'roller';

    if (nextRef && !allowMultipleSlots) {
        Object.entries(nextAssignments).forEach(([otherSlot, value]) => {
            if (String(otherSlot) === slotId) return;
            if (!matchGamePlanPlayerValuesMatch(value, nextRef)) return;
            movedFromSlot = String(otherSlot);
            delete nextAssignments[otherSlot];
        });
    }
    if (nextRef) nextAssignments[slotId] = nextRef;
    else delete nextAssignments[slotId];

    window.pendingMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchGamePlanTab = resolvedPlanId;
    // Write only this plan's sanitized map — never touch the other set-piece maps.
    match[key] = sanitizeMatchGamePlanSetPieceAssignments(nextAssignments, resolvedPlanId);

    try {
        if (typeof window.saveMatchToDatabase === 'function') {
            await window.saveMatchToDatabase(match);
        }
        syncMatchKampplanPanelTeaser(match);
        const slotLabel = getMatchGamePlanSetPieceSlotLabel(resolvedPlanId, slotId);
        const planLabel = getMatchGamePlanSetPiecePlanLabel(resolvedPlanId);
        const movedLabel = movedFromSlot
            ? getMatchGamePlanSetPieceSlotLabel(resolvedPlanId, movedFromSlot)
            : '';
        const message = !nextRef
            ? `${planLabel} ${slotLabel} fjernet`
            : (movedLabel
                ? `${planLabel}: flyttet fra ${movedLabel} til ${slotLabel}`
                : `${planLabel} ${slotLabel} lagret`);
        setMatchDetailFeedback('[data-kampplan-feedback]', message, 'success', 2200);
    } catch (error) {
        console.error(error);
        setMatchDetailFeedback('[data-kampplan-feedback]', error.message || 'Kunne ikke lagre', 'error', 6000);
    }
};

function buildMatchGamePlanSetPiecePlayerOptionHtml(match, planId, slot, player) {
    const playerValue = getMatchGamePlanStarterPlayerValue(player);
    const assignedSlots = getMatchGamePlanSetPieceAssignedSlots(match, planId, playerValue, slot);
    const assignedLabels = assignedSlots.map((assignedSlot) => (
        getMatchGamePlanSetPieceSlotLabel(planId, assignedSlot)
    ));
    const allowMultipleSlots = planId === 'roller';
    const isBusy = !allowMultipleSlots && assignedSlots.length > 0;
    const hasOtherRoles = allowMultipleSlots && assignedSlots.length > 0;
    const posMeta = player.posId ? getMatchGamePlanPositionLabel(player.posId) : 'Ledig';
    const meta = isBusy
        ? `Flytt fra ${assignedLabels[0]}`
        : (hasOtherRoles
            ? `Har også: ${assignedLabels.join(', ')}`
            : posMeta);
    const trailingHtml = isBusy
        ? `<span class="match-game-plan-player-tag is-busy">${escapeMatchHtml(assignedLabels[0])}</span>`
        : (hasOtherRoles
            ? `<span class="match-game-plan-player-tag is-assigned">${escapeMatchHtml(assignedLabels.join(' · '))}</span>`
            : '<span class="match-game-plan-player-tag is-free">Ledig</span>');
    const title = isBusy
        ? `Flytt fra ${assignedLabels[0]}`
        : (hasOtherRoles ? `Kan ha flere roller (${assignedLabels.join(', ')})` : 'Ledig');

    return `
        <button
            type="button"
            class="match-game-plan-player-option ${isBusy ? 'is-busy' : (hasOtherRoles ? 'is-assigned' : 'is-free')}"
            onclick="window.chooseMatchGamePlanSetPiecePlayer('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(planId)}', '${escapeMatchJsString(slot)}', '${escapeMatchJsString(playerValue)}')"
            title="${escapeMatchHtml(title)}"
        >
            ${buildMatchGamePlanPlayerOptionAvatarHtml(player)}
            <span class="match-game-plan-player-copy">
                <strong>${escapeMatchHtml(getMatchGamePlanPlayerShortName(player))}</strong>
                <span class="match-game-plan-player-meta">${escapeMatchHtml(meta)}</span>
            </span>
            ${trailingHtml}
        </button>
    `;
}

function buildMatchGamePlanSetPiecePlayerOptionsHtml(match, planId, slot, starterPlayers) {
    if (!starterPlayers.length) {
        return `
            <div class="match-game-plan-player-empty">
                Sett 11eren først for å velge spillere her.
            </div>
        `;
    }

    return `
        <div class="match-game-plan-player-section">
            <div class="match-game-plan-player-section-list match-game-plan-pos-pick-table-wrap match-game-plan-select-section-panel">
                ${starterPlayers.map(({ posId, player }) =>
                    buildMatchGamePlanSetPiecePlayerOptionHtml(match, planId, slot, { ...player, posId })
                ).join('')}
            </div>
        </div>
    `;
}

window.chooseMatchGamePlanSetPiecePlayer = async function(matchId, planId, slot, playerRef = '') {
    closeMatchGamePlanPlayerSelectModal();
    window.activeMatchGamePlanTab = planId;
    await window.updateMatchGamePlanSetPiecePlayer(matchId, planId, slot, playerRef);
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (match) renderMatchGamePlanSetPiecePage(match, planId);
};

window.openMatchGamePlanSetPiecePlayerSelect = function(matchId, planId, slot) {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    const modal = document.getElementById('tacticalPlayerModal');
    const list = document.getElementById('tactical-player-list');
    const label = document.getElementById('tactical-pos-label');
    const title = modal?.querySelector('h3');
    if (!match || !modal || !list) return;

    window.activeMatchGamePlanTab = planId;
    window.setMatchGamePlanSetPieceActiveSlot(planId, slot);

    const starterPlayers = getMatchGamePlanSetPieceStarterPlayers(match);
    const assignments = getMatchGamePlanSetPieceAssignments(match, planId);
    const selectedValue = String(assignments[slot] || '').trim();
    const selectedPlayer = resolveMatchGamePlanAssignedPlayer(match, selectedValue, starterPlayers);
    const planLabel = getMatchGamePlanSetPiecePlanLabel(planId);
    const slotLabel = getMatchGamePlanSetPieceSlotLabel(planId, slot);
    const actionSubtitle = selectedPlayer || selectedValue ? 'Bytt spiller' : 'Velg spiller';

    if (title) {
        title.innerHTML = `
            ${buildMatchGamePlanHeadingAvatarHtml(selectedPlayer, slotLabel)}
            <span class="match-game-plan-heading-copy">
                <span class="match-game-plan-heading-title">${escapeMatchHtml(selectedPlayer ? selectedPlayer.navn : 'Ledig')}</span>
                <span class="match-game-plan-heading-subtitle">${escapeMatchHtml(actionSubtitle)} · ${escapeMatchHtml(planLabel)} ${escapeMatchHtml(slotLabel)}</span>
            </span>
        `;
    }
    if (label) label.innerText = '';
    removeMatchGamePlanClearPlayerButton(modal);
    modal.classList.remove('is-player-insight');

    list.innerHTML = buildMatchGamePlanSetPiecePlayerOptionsHtml(match, planId, slot, starterPlayers);

    if (selectedPlayer) {
        removeMatchGamePlanClearPlayerButton(modal);
        const actions = modal.querySelector('.match-game-plan-select-header-actions');
        if (actions) {
            const clearButton = document.createElement('button');
            clearButton.type = 'button';
            clearButton.className = 'bsk-btn bsk-btn-icon bsk-btn-danger';
            clearButton.dataset.matchGamePlanClearPlayer = 'true';
            clearButton.title = `Fjern spiller fra ${planLabel} ${slotLabel}`;
            clearButton.setAttribute('aria-label', `Fjern spiller fra ${planLabel} ${slotLabel}`);
            clearButton.onclick = () => window.chooseMatchGamePlanSetPiecePlayer(matchId, planId, slot, '');
            clearButton.innerHTML = '<i class="fa-solid fa-user-minus" aria-hidden="true"></i>';
            const closeButton = actions.querySelector('[data-close-player-select]');
            if (closeButton) actions.insertBefore(clearButton, closeButton);
            else actions.appendChild(clearButton);
        }
    }

    showMatchGamePlanPlayerSelectModal(modal);
};

window.updateMatchGamePlanBenchMinute = async function(matchId, playerRef, minute = '') {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match || !playerRef) return;

    window.pendingMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchGamePlanTab = 'bench';
    const currentAssignment = getMatchGamePlanBenchAssignment(match, playerRef);
    match.benchSubstitutionPlan = {
        ...getMatchGamePlanBenchAssignments(match),
        [playerRef]: {
            ...currentAssignment,
            minute: minute || ''
        }
    };
    window.syncMatchGamePlanBenchPanel(match);
    setMatchGamePlanBenchDirty(matchId, true);
};

window.updateMatchGamePlanBenchPosition = async function(matchId, playerRef, position = '') {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match || !playerRef) return;

    window.pendingMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchGamePlanTab = 'bench';
    const currentAssignment = getMatchGamePlanBenchAssignment(match, playerRef);
    match.benchSubstitutionPlan = {
        ...getMatchGamePlanBenchAssignments(match),
        [playerRef]: {
            ...currentAssignment,
            position: position || ''
        }
    };
    window.syncMatchGamePlanBenchPanel(match);
    setMatchGamePlanBenchDirty(matchId, true);
};

window.clearMatchGamePlanBenchAssignment = async function(matchId, playerRef) {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match || !playerRef) return;

    window.pendingMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchGamePlanTab = 'bench';
    match.benchSubstitutionPlan = {
        ...getMatchGamePlanBenchAssignments(match),
        [playerRef]: {
            minute: '',
            position: ''
        }
    };
    window.syncMatchGamePlanBenchPanel(match);
    setMatchGamePlanBenchDirty(matchId, true);
};

window.saveMatchGamePlanBenchPlan = async function(matchId) {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match) return;

    window.pendingMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchDetailsOpenPanel = 'kampplan';
    window.activeMatchGamePlanTab = 'bench';
    const saveButton = getMatchGamePlanBenchSaveButton(matchId);
    const label = saveButton?.querySelector('.match-game-plan-bench-save-label') || saveButton?.querySelector('span');

    if (typeof window.saveMatchToDatabase !== 'function') {
        if (label) label.textContent = 'Feilet';
        if (saveButton) {
            saveButton.disabled = false;
            saveButton.classList.add('is-dirty');
            saveButton.title = 'Kunne ikke lagre';
            saveButton.setAttribute('aria-label', 'Kunne ikke lagre');
        }
        return;
    }

    if (saveButton) {
        saveButton.disabled = true;
        saveButton.classList.add('is-saving', 'is-dirty');
        saveButton.title = 'Lagrer bytter';
        saveButton.setAttribute('aria-label', 'Lagrer bytter');
    }
    if (label) label.textContent = 'Lagrer...';

    try {
        await window.saveMatchToDatabase(match);
        window.dirtyMatchGamePlanBenchMatchIds = window.dirtyMatchGamePlanBenchMatchIds || new Set();
        window.dirtyMatchGamePlanBenchMatchIds.delete(matchId);
        syncMatchKampplanPanelTeaser(match);
        showMatchGamePlanBenchSavedConfirmation(matchId);
    } catch (error) {
        console.error('Kunne ikke lagre bytter', error);
        if (saveButton) {
            saveButton.disabled = false;
            saveButton.classList.add('is-dirty');
            saveButton.classList.remove('is-saved');
            const icon = saveButton.querySelector('i');
            if (icon) icon.className = 'fa-solid fa-floppy-disk';
            saveButton.title = error.message || 'Lagring feilet';
            saveButton.setAttribute('aria-label', error.message || 'Lagring feilet');
        }
        if (label) label.textContent = 'Prøv igjen';
        setMatchDetailFeedback('[data-kampplan-feedback]', error.message || 'Kunne ikke lagre bytter', 'error', 6000);
    } finally {
        if (saveButton) saveButton.classList.remove('is-saving');
    }
};

window.moveMatchGamePlanPlayerPosition = async function(matchId, fromPosId, toPosId) {
    if (!fromPosId || fromPosId === toPosId) return;

    if (isMatchPlayerSelectSandbox(matchId)) {
        const lineup = { ...getMatchPlayerSelectLineup({ id: MATCH_PLAYER_SELECT_SANDBOX_ID }) };
        const movingPlayer = lineup[fromPosId] || null;
        const targetPlayer = lineup[toPosId] || null;
        if (!movingPlayer) return;

        lineup[toPosId] = movingPlayer;
        lineup[fromPosId] = targetPlayer || null;
        if (typeof window.applyTacticalSandboxLineup === 'function') {
            window.applyTacticalSandboxLineup(lineup, [fromPosId, toPosId]);
        }
        closeMatchGamePlanPlayerSelectModal();
        return;
    }

    const match = (window.activeMatches || []).find(item => item.id === matchId);
    if (!match) return;

    const draft = getMatchGamePlanDraft(match);
    const lineup = { ...getMatchGamePlanDraftLineup(match) };
    const movingPlayer = lineup[fromPosId] || null;
    const targetPlayer = lineup[toPosId] || null;
    if (!movingPlayer) return;

    lineup[toPosId] = movingPlayer;
    lineup[fromPosId] = targetPlayer || null;
    draft.lineup = lineup;
    markMatchGamePlanDraftTouched(match);

    refreshMatchGamePlanLineupAfterChange(match, [fromPosId, toPosId]);
    closeMatchGamePlanPlayerSelectModal();
};

function buildMatchGamePlanSelectActionsHtml(matchId, posId, mode) {
    return `
        <div class="match-game-plan-select-actions" role="group" aria-label="Handling">
            <button
                type="button"
                class="match-game-plan-select-action bsk-btn bsk-btn-chip ${mode === 'position' ? 'is-active' : ''}"
                aria-pressed="${mode === 'position' ? 'true' : 'false'}"
                onclick="window.openMatchGamePlanPlayerSelect('${escapeMatchJsString(matchId)}', '${escapeMatchJsString(posId)}', 'position')"
            >
                <i class="fa-solid fa-arrows-left-right" aria-hidden="true"></i>
                <span>Bytt posisjon</span>
            </button>
            <button
                type="button"
                class="match-game-plan-select-action bsk-btn bsk-btn-chip ${mode === 'player' ? 'is-active' : ''}"
                aria-pressed="${mode === 'player' ? 'true' : 'false'}"
                onclick="window.openMatchGamePlanPlayerSelect('${escapeMatchJsString(matchId)}', '${escapeMatchJsString(posId)}', 'player')"
            >
                <i class="fa-solid fa-user-pen" aria-hidden="true"></i>
                <span>Bytt spiller</span>
            </button>
        </div>
    `;
}

function buildMatchGamePlanSelectCurrentStripHtml(match, posId, player) {
    if (!player) return '';

    const posStat = getPlayerPositionStatForPos(player, posId);
    const seasonStat = getMatchGamePlanPlayerSeasonStat(player, match);
    const posCode = getMatchGamePlanPositionBadgeLabel(posId, getMatchPlayerSelectFormation(match));
    const matches = Math.max(0, Math.floor(Number(posStat?.matches) || 0));
    const bidrag = matches > 0
        ? (Math.round((Number(posStat.points) || 0) / matches * 10) / 10)
        : null;
    const formValue = posStat ? Number(computeMatchGamePlanPositionForm(posStat.entries)) || 0 : 0;
    const seasonValue = posStat ? Number(computeMatchGamePlanPositionSeason(posStat, seasonStat)) || 0 : 0;
    const stats = [
        { label: 'K', value: matches > 0 ? String(matches) : '—' },
        { label: 'Bidrag', value: bidrag != null ? String(bidrag) : '—' },
        { label: 'Form', value: formValue > 0 ? String(formValue) : '—' },
        {
            label: 'Sesong',
            value: seasonValue > 0 ? (Math.round(seasonValue * 10) / 10).toFixed(1) : '—'
        }
    ];

    return `
        <div class="match-game-plan-select-current" aria-label="Nåværende på ${escapeMatchHtml(posCode)}">
            <p class="match-game-plan-select-current-label">Nå på ${escapeMatchHtml(posCode)}</p>
            <div class="match-game-plan-select-current-stats">
                ${stats.map(stat => `
                    <div class="match-game-plan-select-current-stat">
                        <span class="match-game-plan-select-current-stat-label">${escapeMatchHtml(stat.label)}</span>
                        <span class="match-game-plan-select-current-stat-value">${escapeMatchHtml(stat.value)}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function buildMatchGamePlanPositionOptionsHtml(match, posId) {
    const lineup = getMatchPlayerSelectLineup(match);
    const currentPlayer = lineup[posId];
    if (!currentPlayer) return '';
    const positions = getMatchGamePlanDraftFormationPositions(match);

    return Object.keys(positions)
        .filter(targetPosId => targetPosId !== posId)
        .filter(targetPosId => !matchGamePlanSamePlayer(lineup[targetPosId], currentPlayer))
        .sort(compareMatchGamePlanPositions)
        .map(targetPosId => {
            const targetPlayer = lineup[targetPosId];
            const score = getMatchGamePlanPositionScore(currentPlayer, targetPosId, match);
            const positionLabel = getMatchGamePlanPositionLabel(targetPosId);
            const avatarHtml = targetPlayer
                ? buildMatchGamePlanPlayerOptionAvatarHtml(targetPlayer)
                : `<span class="match-game-plan-player-avatar"><span>${escapeMatchHtml(targetPosId)}</span></span>`;
            const detail = targetPlayer
                ? `Bytt med ${getMatchGamePlanPlayerShortName(targetPlayer)}`
                : 'Ledig posisjon';

            return `
                <button
                    type="button"
                    class="match-game-plan-player-option"
                    onclick="window.moveMatchGamePlanPlayerPosition('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(posId)}', '${escapeMatchJsString(targetPosId)}')"
                >
                    <span class="match-game-plan-player-status-dot ${targetPlayer ? 'is-on-pitch' : 'is-off-pitch'}" title="${targetPlayer ? 'Opptatt' : 'Ledig'}"></span>
                    ${avatarHtml}
                    <span class="match-game-plan-player-copy">
                        <strong>${escapeMatchHtml(positionLabel)}</strong>
                        <span>${escapeMatchHtml(detail)}</span>
                    </span>
                    ${buildMatchGamePlanFitTagHtml(score)}
                </button>
            `;
        })
        .join('');
}

function formatMatchGamePlanXp(goals, assists, matches) {
    const matchCount = Math.max(0, Math.floor(Number(matches) || 0));
    if (matchCount <= 0) return '—';
    const totalMa = Math.max(0, Math.floor(Number(goals) || 0))
        + Math.max(0, Math.floor(Number(assists) || 0));
    if (totalMa <= 0) return '0.0';
    return (Math.round((totalMa / matchCount) * 10) / 10).toFixed(1);
}

function getPlayerPositionStatRowsCached(player) {
    if (!player) return [];
    window._matchGamePlanPositionStatRowsCache = window._matchGamePlanPositionStatRowsCache || new Map();
    const cacheKey = player.id || player.navn || '';
    if (!cacheKey) return buildPlayerPositionMatchStats(player);
    if (!window._matchGamePlanPositionStatRowsCache.has(cacheKey)) {
        window._matchGamePlanPositionStatRowsCache.set(cacheKey, buildPlayerPositionMatchStats(player));
    }
    return window._matchGamePlanPositionStatRowsCache.get(cacheKey) || [];
}

function getPlayerPositionStatForPos(player, posId) {
    if (!player || !posId) return null;
    return getPlayerPositionStatRowsCached(player).find(row => row.posId === posId) || null;
}

function buildMatchGamePlanExperiencedPlayersTableHtml(match, posId, experienced, selectedPlayer = null) {
    if (!experienced.length) return '';

    const bodyRows = experienced.map(({ player, posStat, seasonStat }) => {
        const isSelected = matchGamePlanSamePlayer(player, selectedPlayer);
        const snittBidrag = posStat.matches > 0
            ? (Math.round((posStat.points / posStat.matches) * 10) / 10)
            : 0;
        const maText = (posStat.goals > 0 || posStat.assists > 0)
            ? `${posStat.goals}/${posStat.assists}`
            : '—';
        const formValue = computeMatchGamePlanPositionForm(posStat.entries);
        const seasonValue = computeMatchGamePlanPositionSeason(posStat, seasonStat);
        const formText = formValue > 0 ? String(formValue) : '—';
        const seasonText = seasonValue > 0
            ? (Math.round(seasonValue * 10) / 10).toFixed(1)
            : '—';
        const xpText = formatMatchGamePlanXp(posStat.goals, posStat.assists, posStat.matches);
        const existingPosId = getMatchGamePlanPlayerPitchPosId(match, player);
        const onclick = isSelected || existingPosId === posId
            ? `window.closePlayerSelect()`
            : (existingPosId
                ? `window.moveMatchGamePlanPlayerPosition('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(existingPosId)}', '${escapeMatchJsString(posId)}')`
                : `window.chooseMatchGamePlanPlayer('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(posId)}', '${escapeMatchJsString(player.id)}')`);
        const title = isSelected
            ? `${player.navn} · Valgt nå`
            : (existingPosId
                ? `${player.navn} · Bytt hit fra ${getMatchGamePlanPositionBadgeLabel(existingPosId, getMatchPlayerSelectFormation(match))}`
                : player.navn);

        return `
            <tr
                class="match-game-plan-pos-pick-row${isSelected ? ' is-selected' : ''}"
                role="button"
                tabindex="0"
                title="${escapeMatchHtml(title)}"
                onclick="${onclick}"
                onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();${onclick};}"
            >
                <td class="match-game-plan-pos-pick-player">
                    ${buildMatchGamePlanPlayerOptionAvatarHtml(player)}
                </td>
                <td>${posStat.matches || '—'}</td>
                <td>${posStat.matches > 0 ? snittBidrag : '—'}</td>
                <td>${escapeMatchHtml(maText)}</td>
                <td>${escapeMatchHtml(xpText)}</td>
                <td>${escapeMatchHtml(formText)}</td>
                <td>${escapeMatchHtml(seasonText)}</td>
            </tr>
        `;
    }).join('');

    return `
        <table class="match-game-plan-insight-table match-game-plan-pos-pick-table">
            <thead>
                <tr>
                    <th aria-label="Spiller"></th>
                    <th title="Antall kamper">K</th>
                    <th title="Snitt kampbidrag">Bidrag</th>
                    <th title="Mål / Assist">M/A</th>
                    <th title="Mål+assist per kamp">XP</th>
                    <th title="Form fra snitt på posisjonen (siste 5)">Form</th>
                    <th title="Sesongscore fra snitt på posisjonen">Sesong</th>
                </tr>
            </thead>
            <tbody>${bodyRows}</tbody>
        </table>
    `;
}

function buildMatchGamePlanPlayerSelectOptionHtml(match, posId, player) {
    const existingPosId = getMatchGamePlanPlayerPitchPosId(match, player);
    const score = getMatchGamePlanPositionScore(player, posId, match);
    const trailingHtml = existingPosId
        ? `<span class="match-game-plan-player-tag is-pitch">${escapeMatchHtml(getMatchGamePlanPositionBadgeLabel(existingPosId, getMatchPlayerSelectFormation(match)))}</span>`
        : buildMatchGamePlanFitTagHtml(score);
    const onclick = existingPosId
        ? `window.moveMatchGamePlanPlayerPosition('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(existingPosId)}', '${escapeMatchJsString(posId)}')`
        : `window.chooseMatchGamePlanPlayer('${escapeMatchJsString(match.id)}', '${escapeMatchJsString(posId)}', '${escapeMatchJsString(player.id)}')`;
    const titleAttr = existingPosId
        ? ` title="Bytt hit fra ${escapeMatchHtml(existingPosId)}"`
        : '';
    const meta = existingPosId ? 'Bytt hit' : '';

    return `
        <button
            type="button"
            class="match-game-plan-player-option"
            onclick="${onclick}"${titleAttr}
        >
            <span class="match-game-plan-player-option-main">
                ${buildMatchGamePlanPlayerOptionAvatarHtml(player)}
                <span class="match-game-plan-player-copy">
                    <strong>${escapeMatchHtml(player.navn)}</strong>
                    ${meta ? `<span class="match-game-plan-player-meta">${escapeMatchHtml(meta)}</span>` : ''}
                </span>
                ${trailingHtml}
            </span>
        </button>
    `;
}

function buildMatchGamePlanPlayerOptionsHtml(match, posId, selectedPlayer) {
    const players = getMatchPlayerSelectPlayers(match);

    if (!players.length && !selectedPlayer) return '';

    const experienced = [];
    const others = [];
    const seenKeys = new Set();

    const pushExperienced = (player, posStat) => {
        const key = player?.id || player?.navn || '';
        if (!key || seenKeys.has(`exp:${key}`)) return;
        seenKeys.add(`exp:${key}`);
        const safeStat = posStat || {
            posId,
            matches: 0,
            points: 0,
            goals: 0,
            assists: 0,
            bb: 0,
            ratingsSum: 0,
            ratingsCount: 0,
            entries: []
        };
        experienced.push({
            player,
            posStat: safeStat,
            seasonStat: getMatchGamePlanPlayerSeasonStat(player, match),
            snittBidrag: safeStat.matches > 0 ? safeStat.points / safeStat.matches : 0,
            xp: safeStat.matches > 0 ? (safeStat.goals + safeStat.assists) / safeStat.matches : 0
        });
    };

    players.forEach((player) => {
        const posStat = getPlayerPositionStatForPos(player, posId);
        if (posStat?.matches > 0) {
            pushExperienced(player, posStat);
        } else if (!matchGamePlanSamePlayer(player, selectedPlayer)) {
            others.push(player);
        }
    });

    // Valgt spiller skal alltid ligge i «Har spilt» for sammenligning.
    if (selectedPlayer) {
        pushExperienced(selectedPlayer, getPlayerPositionStatForPos(selectedPlayer, posId));
    }

    experienced.sort((a, b) => (
        b.snittBidrag - a.snittBidrag
        || b.xp - a.xp
        || String(a.player.navn || '').localeCompare(String(b.player.navn || ''), 'nb', { sensitivity: 'base' })
    ));
    others.sort((a, b) =>
        String(a.navn || '').localeCompare(String(b.navn || ''), 'nb', { sensitivity: 'base' })
    );

    const posCode = getMatchGamePlanPositionBadgeLabel(posId, getMatchPlayerSelectFormation(match));
    const sections = [];

    if (experienced.length) {
        sections.push(`
            <div class="match-game-plan-player-section">
                <div class="match-game-plan-pos-pick-table-wrap match-game-plan-select-section-panel">
                    <p class="match-game-plan-player-section-title">
                        Har spilt ${escapeMatchHtml(posCode)}
                        <span class="match-game-plan-player-section-count">${experienced.length}</span>
                    </p>
                    ${buildMatchGamePlanExperiencedPlayersTableHtml(match, posId, experienced, selectedPlayer)}
                </div>
            </div>
        `);
    }

    if (others.length) {
        sections.push(`
            <div class="match-game-plan-player-section">
                <div class="match-game-plan-player-section-list match-game-plan-pos-pick-table-wrap match-game-plan-select-section-panel match-game-plan-select-others">
                    <p class="match-game-plan-player-section-title">
                        Øvrige i troppen
                        <span class="match-game-plan-player-section-count">${others.length}</span>
                    </p>
                    ${others.map(player =>
                        buildMatchGamePlanPlayerSelectOptionHtml(match, posId, player)
                    ).join('')}
                </div>
            </div>
        `);
    }

    return sections.join('');
}

function removeMatchGamePlanClearPlayerButton(modal) {
    modal?.querySelector('[data-match-game-plan-clear-player]')?.remove();
}

function renderMatchGamePlanClearPlayerButton(modal, matchId, posId) {
    removeMatchGamePlanClearPlayerButton(modal);
    const actions = modal?.querySelector('.match-game-plan-select-header-actions');
    if (!actions) return;

    const clearButton = document.createElement('button');
    clearButton.type = 'button';
    clearButton.className = 'bsk-btn bsk-btn-icon bsk-btn-danger';
    clearButton.dataset.matchGamePlanClearPlayer = 'true';
    clearButton.title = `Fjern spiller fra ${posId}`;
    clearButton.setAttribute('aria-label', `Fjern spiller fra ${posId}`);
    clearButton.onclick = () => window.chooseMatchGamePlanPlayer(matchId, posId, '');
    clearButton.innerHTML = '<i class="fa-solid fa-user-minus" aria-hidden="true"></i>';

    const closeButton = actions.querySelector('[data-close-player-select]');
    if (closeButton) actions.insertBefore(clearButton, closeButton);
    else actions.appendChild(clearButton);
}

window.openMatchGamePlanPlayerSelect = function(matchId, posId, mode = null) {
    const match = getMatchPlayerSelectMatch(matchId);
    const modal = document.getElementById('tacticalPlayerModal');
    const list = document.getElementById('tactical-player-list');
    const label = document.getElementById('tactical-pos-label');
    const title = modal?.querySelector('h3');
    if (!match || !modal || !list) return;

    const lineup = getMatchPlayerSelectLineup(match);
    const selectedPlayer = lineup[posId] || null;
    const currentMode = mode || 'player';
    const positionLabel = getMatchGamePlanPositionLabel(posId);
    const actionSubtitle = !selectedPlayer
        ? 'Velg spiller'
        : (currentMode === 'position' ? 'Bytt posisjon' : 'Bytt spiller');

    if (title) {
        title.innerHTML = `
            ${buildMatchGamePlanHeadingAvatarHtml(selectedPlayer, posId)}
            <span class="match-game-plan-heading-copy">
                <span class="match-game-plan-heading-title">${escapeMatchHtml(selectedPlayer ? selectedPlayer.navn : 'Ledig')}</span>
                <span class="match-game-plan-heading-subtitle">${escapeMatchHtml(actionSubtitle)} · ${escapeMatchHtml(positionLabel)}</span>
            </span>
        `;
    }
    if (label) label.innerText = '';
    removeMatchGamePlanClearPlayerButton(modal);
    modal.classList.remove('is-player-insight');

    const bodyHtml = currentMode === 'position' && selectedPlayer
        ? buildMatchGamePlanPositionOptionsHtml(match, posId)
        : buildMatchGamePlanPlayerOptionsHtml(match, posId, selectedPlayer);
    const emptyHtml = `
        <div class="match-game-plan-player-empty">
            ${currentMode === 'position'
                ? 'Ingen posisjoner å bytte til.'
                : (isMatchPlayerSelectSandbox(match)
                    ? 'Ingen spillere å velge.'
                    : 'Ingen spillere i kamptroppen. Trykk oppmøte for å registrere.')}
        </div>
    `;

    list.innerHTML = [
        selectedPlayer ? buildMatchGamePlanSelectActionsHtml(matchId, posId, currentMode) : '',
        selectedPlayer ? buildMatchGamePlanSelectCurrentStripHtml(match, posId, selectedPlayer) : '',
        bodyHtml || emptyHtml
    ].join('');

    if (selectedPlayer) {
        renderMatchGamePlanClearPlayerButton(modal, matchId, posId);
    }

    showMatchGamePlanPlayerSelectModal(modal);
};

function getPlayerMatchLineupPositionId(match, player) {
    if (!match || !player) return '';

    if (match.lineupRefs && typeof match.lineupRefs === 'object') {
        const entry = Object.entries(match.lineupRefs).find(([, ref]) => (
            ref && window.playerRefMatches(ref, player)
        ));
        if (entry?.[0]) return entry[0];
    }

    if (match.lineup && typeof match.lineup === 'object') {
        const entry = Object.entries(match.lineup).find(([, lineupPlayer]) => (
            lineupPlayer && matchGamePlanSamePlayer(lineupPlayer, player)
        ));
        if (entry?.[0]) return entry[0];
    }

    return '';
}

function parseMatchLiveSubMinute(value) {
    return Math.floor(Number(String(value ?? '').trim().replace(/'$/, '')) || 0);
}

function getMatchLiveSubPlayerFullName(ref) {
    if (!ref) return '';
    const player = typeof window.findPlayerByRef === 'function'
        ? window.findPlayerByRef(ref)
        : null;
    return String(player?.navn || (typeof window.getPlayerNameFromRef === 'function'
        ? window.getPlayerNameFromRef(ref)
        : ref) || '').trim();
}

function getMatchLiveSubPlayerNameParts(ref) {
    const full = getMatchLiveSubPlayerFullName(ref);
    if (!full) return { first: '', last: 'Ukjent', full: 'Ukjent' };
    const parts = full.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
        return { first: '', last: parts[0], full };
    }
    return {
        first: parts.slice(0, -1).join(' '),
        last: parts[parts.length - 1],
        full
    };
}

function getMatchLiveSubPlayerLabel(ref) {
    return getMatchLiveSubPlayerNameParts(ref).last || 'Ukjent';
}

function getMatchLiveSubPlayer(ref) {
    if (!ref) return null;
    return typeof window.findPlayerByRef === 'function'
        ? window.findPlayerByRef(ref)
        : null;
}

function buildMatchSubsLogPlayerCardHtml(ref, extraClass = '') {
    const player = getMatchLiveSubPlayer(ref);
    const photoUrl = getMatchGamePlanPlayerPhotoUrl(player);
    const lastName = player
        ? getMatchGamePlanPlayerLastName(player)
        : getMatchLiveSubPlayerLabel(ref);
    const className = [
        'match-game-plan-lineup-card',
        'match-bench-player',
        'is-filled',
        'match-subs-log-board-card',
        extraClass
    ].filter(Boolean).join(' ');
    return `
        <div class="${className}" aria-hidden="true">
            <span class="match-game-plan-lineup-visual">
                <span class="match-game-plan-lineup-photo-area">
                    <span class="match-game-plan-lineup-photo match-bench-photo">
                        ${photoUrl
                            ? `<img src="${escapeMatchHtml(photoUrl)}" alt="" loading="lazy" decoding="async">`
                            : '<i class="fa-solid fa-user" aria-hidden="true"></i>'}
                    </span>
                </span>
                <strong>${escapeMatchHtml(lastName)}</strong>
            </span>
        </div>
    `;
}

function buildMatchSubsLogSubBoardHtml(outRef, inRef, minute, {
    editableMinute = false,
    outPos = '',
    inPos = '',
    editablePositions = false
} = {}) {
    const minuteValue = parseMatchLiveSubMinute(minute);
    const minuteLabel = `${minuteValue}'`;
    const outName = getMatchLiveSubPlayerLabel(outRef);
    const inName = getMatchLiveSubPlayerLabel(inRef);
    const minuteHtml = editableMinute
        ? `<input
                type="number"
                min="0"
                max="130"
                step="1"
                id="match-subs-log-edit-minute"
                class="match-subs-log-board-minute is-editable"
                value="${minuteValue}"
                aria-label="Kampminutt"
                inputmode="numeric"
            >`
        : `<span class="match-subs-log-board-minute">${escapeMatchHtml(minuteLabel)}</span>`;
    const outPosHtml = editablePositions
        ? `<select id="match-subs-log-edit-out-pos" class="match-subs-log-board-pos" aria-label="Ut-posisjon">${getMatchSubsLogPositionOptionsHtml(outPos)}</select>`
        : '';
    const inPosHtml = editablePositions
        ? `<select id="match-subs-log-edit-in-pos" class="match-subs-log-board-pos" aria-label="Inn-posisjon">${getMatchSubsLogPositionOptionsHtml(inPos)}</select>`
        : '';
    return `
        <div class="match-subs-log-board${editablePositions ? ' has-positions' : ''}" aria-label="${escapeMatchHtml(inName)} inn, ${escapeMatchHtml(outName)} ut, ${escapeMatchHtml(minuteLabel)}">
            <div class="match-subs-log-board-player is-in">
                ${buildMatchSubsLogPlayerCardHtml(inRef)}
            </div>
            <span class="match-subs-log-board-marker is-in" title="Inn" aria-hidden="true">
                <i class="fa-solid fa-caret-down"></i>
            </span>
            ${minuteHtml}
            <span class="match-subs-log-board-marker is-out" title="Ut" aria-hidden="true">
                <i class="fa-solid fa-caret-up"></i>
            </span>
            <div class="match-subs-log-board-player is-out">
                ${buildMatchSubsLogPlayerCardHtml(outRef)}
            </div>
            ${editablePositions ? `
                <div class="match-subs-log-board-pos-slot is-in">${inPosHtml}</div>
                <span class="match-subs-log-board-pos-gap" aria-hidden="true"></span>
                <span class="match-subs-log-board-pos-gap" aria-hidden="true"></span>
                <span class="match-subs-log-board-pos-gap" aria-hidden="true"></span>
                <div class="match-subs-log-board-pos-slot is-out">${outPosHtml}</div>
            ` : ''}
        </div>
    `;
}

function getMatchLiveSubsLogEventCount(match) {
    const subs = Array.isArray(match?.liveSubstitutions) ? match.liveSubstitutions.length : 0;
    const moves = Array.isArray(match?.liveLineupMoves) ? match.liveLineupMoves.length : 0;
    const roles = Array.isArray(match?.liveRoleChanges) ? match.liveRoleChanges.length : 0;
    return subs + moves + roles;
}
window.getMatchLiveSubsLogEventCount = getMatchLiveSubsLogEventCount;

function getMatchLiveSubsLogEvents(match) {
    const subs = Array.isArray(match?.liveSubstitutions) ? [...match.liveSubstitutions] : [];
    const moves = Array.isArray(match?.liveLineupMoves) ? [...match.liveLineupMoves] : [];
    const roles = Array.isArray(match?.liveRoleChanges) ? [...match.liveRoleChanges] : [];
    if (!subs.length && !moves.length && !roles.length) return [];

    const events = [];
    subs.forEach((sub, index) => {
        events.push({
            type: 'sub',
            minute: parseMatchLiveSubMinute(sub?.minute),
            order: index,
            index,
            sub
        });
    });
    moves.forEach((move, index) => {
        events.push({
            type: 'move',
            minute: parseMatchLiveSubMinute(move?.minute),
            order: 1000 + index,
            index,
            move
        });
    });
    roles.forEach((change, index) => {
        events.push({
            type: 'role',
            minute: parseMatchLiveSubMinute(change?.minute),
            order: 2000 + index,
            index,
            change
        });
    });
    events.sort((a, b) => a.minute - b.minute || a.order - b.order);
    return events;
}

/** Tekstrader for Live-kortet («Live bytter»). */
function buildMatchLiveSubsLogTextRowsHtml(events) {
    return events.map((event) => {
        const minuteLabel = `${event.minute}'`;
        const editAttrs = `type="button" class="match-subs-log-item${event.type === 'move' ? ' is-move' : ''}${event.type === 'role' ? ' is-role' : ''}" data-match-stat-action="sub-log-edit" data-kind="${escapeMatchHtml(event.type)}" data-index="${event.index}" title="Rediger eller slett"`;
        if (event.type === 'move') {
            const move = event.move || {};
            const aName = getMatchLiveSubPlayerLabel(move.aId);
            const bName = getMatchLiveSubPlayerLabel(move.bId);
            const aPos = getMatchGamePlanPositionBadgeLabel(move.aPos || '');
            const bPos = getMatchGamePlanPositionBadgeLabel(move.bPos || '');
            return `
                <li>
                    <button ${editAttrs}>
                        <span class="match-subs-log-minute">${escapeMatchHtml(minuteLabel)}</span>
                        <span class="match-subs-log-text">
                            Rokering: ${escapeMatchHtml(aName)} (${escapeMatchHtml(aPos)}) ↔ ${escapeMatchHtml(bName)} (${escapeMatchHtml(bPos)})
                        </span>
                    </button>
                </li>
            `;
        }

        if (event.type === 'role') {
            const change = event.change || {};
            const playerName = getMatchLiveSubPlayerLabel(change.playerId);
            const fromPos = getMatchGamePlanPositionBadgeLabel(change.fromRole || change.slotId || '');
            const toPos = getMatchGamePlanPositionBadgeLabel(change.toRole || '');
            const playerBit = playerName && playerName !== '—' ? ` (${escapeMatchHtml(playerName)})` : '';
            return `
                <li>
                    <button ${editAttrs}>
                        <span class="match-subs-log-minute">${escapeMatchHtml(minuteLabel)}</span>
                        <span class="match-subs-log-text">
                            ${escapeMatchHtml(fromPos)} → ${escapeMatchHtml(toPos)}${playerBit}
                        </span>
                    </button>
                </li>
            `;
        }

        const sub = event.sub || {};
        const outName = getMatchLiveSubPlayerLabel(sub.outId);
        const inName = getMatchLiveSubPlayerLabel(sub.inId);
        const outPos = getMatchGamePlanPositionBadgeLabel(sub.posId || '');
        const inPosId = sub.inPosId || sub.posId || '';
        const inPos = getMatchGamePlanPositionBadgeLabel(inPosId);
        const reshuffle = Boolean(sub.inPosId && sub.posId && sub.inPosId !== sub.posId);
        const fillChain = Array.isArray(sub.fillChain) && sub.fillChain.length
            ? sub.fillChain
            : (sub.fillFromPos
                ? [{ fromPos: sub.fillFromPos, toPos: sub.posId, playerId: sub.fillId || '' }]
                : []);
        const chainBit = reshuffle && fillChain.length
            ? fillChain.map((step) => {
                const mover = getMatchLiveSubPlayerLabel(step.playerId);
                const fromPos = getMatchGamePlanPositionBadgeLabel(step.fromPos || '');
                const toPos = getMatchGamePlanPositionBadgeLabel(step.toPos || '');
                return `${escapeMatchHtml(mover)} ${escapeMatchHtml(fromPos)}→${escapeMatchHtml(toPos)}`;
            }).join(' · ')
            : '';
        const fillBit = chainBit ? ` · ${chainBit}` : '';
        const inBit = reshuffle
            ? `${escapeMatchHtml(inName)} inn på ${escapeMatchHtml(inPos)}`
            : `${escapeMatchHtml(inName)} inn`;

        return `
            <li>
                <button ${editAttrs}>
                    <span class="match-subs-log-minute">${escapeMatchHtml(minuteLabel)}</span>
                    <span class="match-subs-log-text">
                        ${escapeMatchHtml(outName)} ut (${escapeMatchHtml(outPos)}) → ${inBit}${fillBit}
                    </span>
                </button>
            </li>
        `;
    }).join('');
}

/** Lean Clash-rader for kampdetalj («Banetid» / Bytter-fanen) — matcher Spilletid-språk. */
function buildMatchDetailSubsLogGameRowsHtml(events) {
    const posBadge = (label) => label
        ? `<span class="match-subs-log-pos">${escapeMatchHtml(label)}</span>`
        : `<span class="match-subs-log-pos is-empty" aria-hidden="true"></span>`;
    const playerAvatar = (ref, side = 'out') => {
        const names = getMatchLiveSubPlayerNameParts(ref);
        const sideClass = side === 'in' ? ' is-in' : ' is-out';
        const avatar = buildMatchSubsPlayingTimeAvatarHtml(getMatchLiveSubPlayer(ref), names.full);
        const nameblock = `
            <span class="match-subs-log-nameblock">
                ${names.first
                    ? `<span class="match-subs-log-firstname">${escapeMatchHtml(names.first)}</span>`
                    : ''}
                <span class="match-subs-log-lastname">${escapeMatchHtml(names.last)}</span>
            </span>
        `;
        const label = escapeMatchHtml(names.full || names.last || '');
        return side === 'in'
            ? `<span class="match-subs-log-player${sideClass}" aria-label="${label}" title="${label}">${avatar}${nameblock}</span>`
            : `<span class="match-subs-log-player${sideClass}" aria-label="${label}" title="${label}">${nameblock}${avatar}</span>`;
    };
    const arrowHtml = (isSwap = false) => `
        <span class="match-subs-log-arrow${isSwap ? ' is-swap' : ''}" aria-hidden="true"></span>
    `;
    const gameRow = (editAttrs, minuteLabel, leftPos, rightPos, bodyInnerHtml) => {
        const rightLabel = rightPos && rightPos !== leftPos ? rightPos : '';
        return `
        <li>
            <button ${editAttrs}>
                <span class="match-subs-log-minute">${escapeMatchHtml(minuteLabel)}</span>
                ${posBadge(leftPos)}
                <span class="match-subs-log-body">
                    ${bodyInnerHtml}
                </span>
                ${posBadge(rightLabel)}
            </button>
        </li>
    `;
    };

    return events.map((event) => {
        const minuteLabel = `${event.minute}'`;
        const typeClass = event.type === 'move' ? ' is-move' : (event.type === 'role' ? ' is-role' : '');
        if (event.type === 'move') {
            const move = event.move || {};
            const aNames = getMatchLiveSubPlayerNameParts(move.aId);
            const bNames = getMatchLiveSubPlayerNameParts(move.bId);
            const aPos = getMatchGamePlanPositionBadgeLabel(move.aPos || '');
            const bPos = getMatchGamePlanPositionBadgeLabel(move.bPos || '');
            const title = `Rokering: ${aNames.full} (${aPos}) ↔ ${bNames.full} (${bPos})`;
            const editAttrs = `type="button" class="match-subs-log-item is-game-row${typeClass}" data-match-stat-action="sub-log-edit" data-kind="${escapeMatchHtml(event.type)}" data-index="${event.index}" title="${escapeMatchHtml(title)}"`;
            return gameRow(
                editAttrs,
                minuteLabel,
                aPos,
                bPos,
                `
                    ${playerAvatar(move.aId, 'out')}
                    ${arrowHtml(true)}
                    ${playerAvatar(move.bId, 'in')}
                `
            );
        }

        if (event.type === 'role') {
            const change = event.change || {};
            const names = getMatchLiveSubPlayerNameParts(change.playerId);
            const fromPos = getMatchGamePlanPositionBadgeLabel(change.fromRole || change.slotId || '');
            const toPos = getMatchGamePlanPositionBadgeLabel(change.toRole || '');
            const hasPlayer = Boolean(names.full && names.full !== 'Ukjent');
            const title = hasPlayer
                ? `${fromPos} → ${toPos} (${names.full})`
                : `${fromPos} → ${toPos}`;
            const editAttrs = `type="button" class="match-subs-log-item is-game-row${typeClass}" data-match-stat-action="sub-log-edit" data-kind="${escapeMatchHtml(event.type)}" data-index="${event.index}" title="${escapeMatchHtml(title)}"`;
            return gameRow(
                editAttrs,
                minuteLabel,
                fromPos,
                toPos,
                `
                    ${hasPlayer ? playerAvatar(change.playerId, 'out') : '<span class="match-subs-log-player is-out is-empty" aria-hidden="true"></span>'}
                    ${arrowHtml(false)}
                    <span class="match-subs-log-player is-in is-empty" aria-hidden="true"></span>
                `
            );
        }

        const sub = event.sub || {};
        const outNames = getMatchLiveSubPlayerNameParts(sub.outId);
        const inNames = getMatchLiveSubPlayerNameParts(sub.inId);
        const outPos = getMatchGamePlanPositionBadgeLabel(sub.posId || '');
        const inPosId = sub.inPosId || sub.posId || '';
        const inPos = getMatchGamePlanPositionBadgeLabel(inPosId);
        const reshuffle = Boolean(sub.inPosId && sub.posId && sub.inPosId !== sub.posId);
        const fillChain = Array.isArray(sub.fillChain) && sub.fillChain.length
            ? sub.fillChain
            : (sub.fillFromPos
                ? [{ fromPos: sub.fillFromPos, toPos: sub.posId, playerId: sub.fillId || '' }]
                : []);
        const chainTitle = reshuffle && fillChain.length
            ? fillChain.map((step) => {
                const mover = getMatchLiveSubPlayerNameParts(step.playerId).full;
                const fromPos = getMatchGamePlanPositionBadgeLabel(step.fromPos || '');
                const toPos = getMatchGamePlanPositionBadgeLabel(step.toPos || '');
                return `${mover} ${fromPos}→${toPos}`;
            }).join(' · ')
            : '';
        const title = reshuffle
            ? `${outNames.full} ut (${outPos}) → ${inNames.full} inn på ${inPos}${chainTitle ? ` · ${chainTitle}` : ''}`
            : `${outNames.full} ut (${outPos}) → ${inNames.full} inn`;
        const editAttrs = `type="button" class="match-subs-log-item is-game-row${typeClass}" data-match-stat-action="sub-log-edit" data-kind="${escapeMatchHtml(event.type)}" data-index="${event.index}" title="${escapeMatchHtml(title)}"`;

        return gameRow(
            editAttrs,
            minuteLabel,
            outPos,
            reshuffle ? inPos : '',
            `
                ${playerAvatar(sub.outId, 'out')}
                ${arrowHtml(false)}
                ${playerAvatar(sub.inId, 'in')}
            `
        );
    }).join('');
}

/**
 * Bytter-logg HTML.
 * - variant 'live' (default): Live-kortet «Live bytter» (tekstrader)
 * - variant 'detail': kampdetalj «Banetid» (Clash-rader)
 */
function buildMatchLiveSubsLogHtml(match, options = {}) {
    const events = getMatchLiveSubsLogEvents(match);
    if (!events.length) return '';

    const variant = options.variant === 'detail' || options.variant === 'game'
        ? 'detail'
        : 'live';
    const rows = variant === 'detail'
        ? buildMatchDetailSubsLogGameRowsHtml(events)
        : buildMatchLiveSubsLogTextRowsHtml(events);
    const saveHint = variant === 'detail'
        ? 'Trykk en rad for å redigere. Lagre synker bytteloggen med Live.'
        : 'Trykk en rad for å redigere.';
    const ariaLabel = variant === 'detail' ? 'Bytter på kampdetalj' : 'Live bytter';

    return `
        <div class="match-subs-log" aria-label="${ariaLabel}">
            <ul class="match-subs-log-list">
                ${rows}
            </ul>
            ${variant === 'detail' ? buildMatchSubsLogSaveRowHtml(saveHint) : `<p class="match-subs-log-hint">${escapeMatchHtml(saveHint)}</p>`}
        </div>
    `;
}

function buildMatchSubsLogSaveButtonHtml() {
    return `
        <button
            type="button"
            class="match-subs-save-icon-btn"
            onclick="window.saveMatchSubsPanel()"
            title="Lagre bytter"
            aria-label="Lagre bytter"
        >
            <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i>
        </button>
    `;
}

function buildMatchSubsLogSaveRowHtml(hintText) {
    return `
        <div class="match-subs-log-actions">
            <div class="match-subs-hint-field">
                <span class="match-subs-hint-gem" aria-hidden="true"><i class="fa-solid fa-bolt"></i></span>
                <p class="match-subs-log-hint">${escapeMatchHtml(hintText)}</p>
            </div>
            ${buildMatchSubsLogSaveButtonHtml()}
        </div>
        <p class="match-inline-status match-subs-save-state" data-subs-save-state aria-live="polite" hidden></p>
    `;
}

function buildMatchSubsEmptyBoardHtml({ title, copy, actionsHtml = '' }) {
    return `
        <div class="match-subs-empty-board">
            <p class="match-subs-empty-title">${escapeMatchHtml(title)}</p>
            <p class="match-subs-empty-copy">${escapeMatchHtml(copy)}</p>
            ${actionsHtml}
        </div>
    `;
}

window.buildMatchLiveSubsLogHtml = buildMatchLiveSubsLogHtml;
window.getMatchLiveSubsLogEventCount = getMatchLiveSubsLogEventCount;

function getMatchSubsPlayingTimeRows(match) {
    const participantRefs = typeof window.getMatchParticipantRefs === 'function'
        ? window.getMatchParticipantRefs(match)
        : (typeof window.getAttendingPlayerRefs === 'function'
            ? window.getAttendingPlayerRefs(match?.attendance)
            : []);
    const rows = [];
    const seen = new Set();

    const pushPlayer = (playerOrRef) => {
        const player = typeof window.findPlayerByRef === 'function'
            ? (window.findPlayerByRef(playerOrRef) || (typeof playerOrRef === 'object' ? playerOrRef : null))
            : (typeof playerOrRef === 'object' ? playerOrRef : null);
        const key = getMatchSubsLogPlayerStorageKey(player || playerOrRef);
        if (!key || seen.has(key)) return;
        seen.add(key);
        const minutes = getMatchSubsPanelPlayerMinutes(match, player || playerOrRef);
        if (!minutes || minutes <= 0) return;
        const name = player?.navn
            || getMatchLiveSubPlayerLabel(player || playerOrRef)
            || key;
        const positionMinutes = player
            ? getMatchPlayerPositionMinutesMap(match, player)
            : getMatchPlayerPositionMinutesMap(match, playerOrRef);
        const stints = (player
            ? getMatchLiveComputedPositionStints(match, player)
            : getMatchLiveComputedPositionStints(match, playerOrRef))
            .map((stint) => ({
                posId: stint.posId,
                label: getMatchGamePlanPositionBadgeLabel(stint.posId) || stint.posId,
                minutes: Math.max(0, Math.floor(Number(stint.minutes) || 0)),
                from: stint.from,
                to: stint.to
            }))
            .filter((entry) => entry.minutes > 0);
        let positions = stints.length
            ? stints
            : Object.entries(positionMinutes || {})
                .map(([posId, mins]) => ({
                    posId,
                    label: getMatchGamePlanPositionBadgeLabel(posId) || posId,
                    minutes: Math.max(0, Math.floor(Number(mins) || 0))
                }))
                .filter((entry) => entry.minutes > 0)
                .sort((a, b) => b.minutes - a.minutes || compareMatchGamePlanPositions(a.posId, b.posId));
        let positionsSum = positions.reduce((sum, entry) => sum + entry.minutes, 0);
        // Total (on/off) er fasit — skalér posisjonsmerker så vi ikke viser f.eks. «-25» foran 30'.
        if (positions.length && positionsSum > 0 && positionsSum !== minutes) {
            if (positions.length === 1) {
                positions = [{ ...positions[0], minutes }];
            } else {
                const scaled = scaleMatchPositionMinutesMap(
                    Object.fromEntries(positions.map((entry) => [entry.posId, entry.minutes])),
                    minutes
                );
                positions = positions
                    .map((entry) => ({
                        ...entry,
                        minutes: Math.max(0, Math.floor(Number(scaled[entry.posId]) || 0))
                    }))
                    .filter((entry) => entry.minutes > 0);
            }
            positionsSum = positions.reduce((sum, entry) => sum + entry.minutes, 0);
        }
        const diff = positions.length ? (positionsSum - minutes) : 0;
        let positionsLabel = '';
        if (positions.length === 1) {
            positionsLabel = positions[0].label || '';
        } else if (positions.length > 1) {
            positionsLabel = positions
                .map((entry) => `${entry.label} ${entry.minutes}'`)
                .join(' / ');
        }
        rows.push({
            key,
            name,
            minutes,
            positions,
            positionsSum,
            diff,
            positionsLabel,
            player: player || null
        });
    };

    (Array.isArray(participantRefs) ? participantRefs : []).forEach(pushPlayer);

    (Array.isArray(match?.liveSubstitutions) ? match.liveSubstitutions : []).forEach((sub) => {
        pushPlayer(sub?.outId);
        pushPlayer(sub?.inId);
        getMatchSubsLogFillChainSteps(sub).forEach((step) => pushPlayer(step.playerId));
    });
    (Array.isArray(match?.liveLineupMoves) ? match.liveLineupMoves : []).forEach((move) => {
        pushPlayer(move?.aId);
        pushPlayer(move?.bId);
    });
    (Array.isArray(match?.liveRoleChanges) ? match.liveRoleChanges : []).forEach((change) => {
        pushPlayer(change?.playerId);
    });

    const liveMap = typeof window.getMatchLiveMinutesPlayedMap === 'function'
        ? window.getMatchLiveMinutesPlayedMap(match)
        : {};
    Object.keys(liveMap || {}).forEach((ref) => pushPlayer(ref));
    if (match?.minutesPlayed && typeof match.minutesPlayed === 'object') {
        Object.keys(match.minutesPlayed).forEach((ref) => pushPlayer(ref));
    }

    return rows.sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name, 'nb'));
}

function buildMatchSubsPlayingTimeAvatarHtml(player, name) {
    const photoUrl = player ? getMatchGamePlanPlayerPhotoUrl(player) : '';
    if (photoUrl) {
        return `
            <span class="match-subs-playing-time-avatar is-photo" aria-hidden="true">
                <img src="${escapeMatchHtml(photoUrl)}" alt="" loading="lazy" decoding="async">
            </span>
        `;
    }
    return `
        <span class="match-subs-playing-time-avatar" aria-hidden="true">
            <i class="fa-solid fa-user"></i>
        </span>
    `;
}

function buildMatchSubsPlayingTimeBadgesHtml(positions) {
    if (!Array.isArray(positions) || !positions.length) return '';
    if (positions.length === 1) {
        return `
            <span class="match-subs-playing-time-badge">
                <span class="match-subs-playing-time-badge-pos">${escapeMatchHtml(positions[0].label || '')}</span>
            </span>
        `;
    }
    return positions.map((entry) => `
        <span class="match-subs-playing-time-badge is-stint">
            <span class="match-subs-playing-time-badge-pos">${escapeMatchHtml(entry.label || '')}</span>
            <span class="match-subs-playing-time-badge-mins">${escapeMatchHtml(String(entry.minutes))}'</span>
        </span>
    `).join('');
}

function buildMatchSubsPlayingTimeHtml(match) {
    const rows = getMatchSubsPlayingTimeRows(match);
    if (!rows.length) {
        return `
            <div class="match-subs-playing-time" aria-label="Spilletid">
                ${buildMatchSubsEmptyBoardHtml({
                    title: 'Ingen minutter ennå',
                    copy: 'Minutter fylles inn når kampen kjøres i Live, eller når du lagrer Spillerbørs med spilletid.'
                })}
            </div>
        `;
    }
    return `
        <div class="match-subs-playing-time" aria-label="Spilletid">
            <ul class="match-subs-playing-time-list">
                ${rows.map((row) => {
                    const hasPositions = Array.isArray(row.positions) && row.positions.length > 0;
                    const isMulti = hasPositions && row.positions.length > 1;
                    const hasDiff = hasPositions && row.diff !== 0;
                    const diffTone = row.diff > 0 ? 'is-over' : (row.diff < 0 ? 'is-under' : '');
                    const diffLabel = row.diff > 0
                        ? `+${row.diff}`
                        : (row.diff < 0 ? String(row.diff) : '');
                    const diffAria = hasDiff
                        ? (row.diff > 0
                            ? `Bytter ${row.diff} min mer enn total`
                            : `Bytter ${Math.abs(row.diff)} min mindre enn total`)
                        : '';
                    const badgesHtml = hasPositions
                        ? buildMatchSubsPlayingTimeBadgesHtml(row.positions)
                        : '';
                    return `
                    <li class="match-subs-playing-time-row is-game-row${hasPositions ? ' has-positions' : ''}${isMulti ? ' is-multi' : ' is-single'}${hasDiff ? ' has-diff' : ''}">
                        <div class="match-subs-playing-time-player">
                            ${buildMatchSubsPlayingTimeAvatarHtml(row.player, row.name)}
                            <span class="match-subs-playing-time-copy">
                                <span class="match-subs-playing-time-name">${escapeMatchHtml(row.name)}</span>
                                ${hasPositions
                                    ? `<span class="match-subs-playing-time-badges" aria-label="${escapeMatchHtml(row.positionsLabel || 'Posisjoner')}">${badgesHtml}</span>`
                                    : ''}
                            </span>
                        </div>
                        <div class="match-subs-playing-time-total">
                            ${hasDiff
                                ? `<span class="match-subs-playing-time-diff ${diffTone}" title="${escapeMatchHtml(diffAria)}" aria-label="${escapeMatchHtml(diffAria)}">${escapeMatchHtml(diffLabel)}</span>`
                                : ''}
                            <span class="match-subs-playing-time-mins">${escapeMatchHtml(String(row.minutes))}<span class="match-subs-playing-time-mins-unit">'</span></span>
                        </div>
                    </li>`;
                }).join('')}
            </ul>
        </div>
    `;
}

let matchSubsPanelActiveView = 'bytter';

function buildMatchSubsPanelTabsHtml(activeView) {
    const bytterActive = activeView !== 'spilletid';
    const headingLabel = bytterActive ? 'Bytter' : 'Spilletid';
    return `
        <div class="match-subs-view-toolbar">
            <div class="match-subs-section-heading match-subs-playing-time-heading match-subs-view-heading">
                <span data-subs-view-heading>${escapeMatchHtml(headingLabel)}</span>
            </div>
            <div class="match-subs-view-tabs" role="tablist" aria-label="Banetid">
                <button
                    type="button"
                    class="blknapp match-subs-view-tab is-icon${bytterActive ? ' is-active' : ''}"
                    role="tab"
                    aria-selected="${bytterActive ? 'true' : 'false'}"
                    aria-label="Bytter"
                    title="Bytter"
                    data-subs-view-tab="bytter"
                    onclick="window.setMatchSubsPanelView('bytter')"
                ><span class="match-subs-view-tab-sub-icon" aria-hidden="true"></span></button>
                <button
                    type="button"
                    class="blknapp match-subs-view-tab is-icon${bytterActive ? '' : ' is-active'}"
                    role="tab"
                    aria-selected="${bytterActive ? 'false' : 'true'}"
                    aria-label="Spilletid"
                    title="Spilletid"
                    data-subs-view-tab="spilletid"
                    onclick="window.setMatchSubsPanelView('spilletid')"
                ><i class="fa-solid fa-stopwatch" aria-hidden="true"></i></button>
            </div>
        </div>
    `;
}

window.setMatchSubsPanelView = function(view) {
    matchSubsPanelActiveView = view === 'spilletid' ? 'spilletid' : 'bytter';
    const body = document.getElementById('kampdetaljer-bytter');
    if (!body) return;
    body.dataset.subsView = matchSubsPanelActiveView;
    body.querySelectorAll('[data-subs-view-panel]').forEach((panel) => {
        const isActive = panel.dataset.subsViewPanel === matchSubsPanelActiveView;
        panel.hidden = !isActive;
    });
    body.querySelectorAll('[data-subs-view-tab]').forEach((btn) => {
        const isActive = btn.dataset.subsViewTab === matchSubsPanelActiveView;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    const heading = body.querySelector('[data-subs-view-heading]');
    if (heading) {
        heading.textContent = matchSubsPanelActiveView === 'spilletid' ? 'Spilletid' : 'Bytter';
    }
};

function buildMatchSubsPanelBodyHtml(match) {
    const activeView = matchSubsPanelActiveView === 'spilletid' ? 'spilletid' : 'bytter';
    const subsHtml = buildMatchLiveSubsLogHtml(match, { variant: 'detail' });
    const bytterPanel = subsHtml || `
        <div class="match-subs-log-empty">
            ${buildMatchSubsEmptyBoardHtml({
                title: 'Ingen bytter ennå',
                copy: 'Bytt i Live under kampen — da lander de her. Lagre synker bytteloggen med Live begge veier.',
                actionsHtml: `
                    <div class="match-subs-log-actions is-empty">
                        ${buildMatchSubsLogSaveButtonHtml()}
                    </div>
                    <p class="match-inline-status match-subs-save-state" data-subs-save-state aria-live="polite" hidden></p>
                `
            })}
        </div>
    `;
    return `
        ${buildMatchSubsPanelTabsHtml(activeView)}
        <div class="match-subs-view-panel" data-subs-view-panel="bytter"${activeView === 'bytter' ? '' : ' hidden'}>
            ${bytterPanel}
        </div>
        <div class="match-subs-view-panel" data-subs-view-panel="spilletid"${activeView === 'spilletid' ? '' : ' hidden'}>
            ${buildMatchSubsPlayingTimeHtml(match)}
        </div>
    `;
}

function getMatchSubsLogPositionOptionsHtml(selectedPosId, { includeEmpty = false, allRoles = false } = {}) {
    const options = [];
    if (includeEmpty) {
        options.push(`<option value=""${selectedPosId ? '' : ' selected'}>Velg</option>`);
    }
    const match = getMatchSubsLogEditorMatch();
    const formationId = match ? getMatchGamePlanFormation(match) : '';
    let ids = allRoles || !match
        ? getMatchGamePlanKnownPositionIds()
        : [...getMatchGamePlanFormationPositionIds(formationId)];
    if (selectedPosId && !ids.includes(selectedPosId)) ids.push(selectedPosId);
    ids.forEach((posId) => {
        const label = getMatchGamePlanPositionBadgeLabel(posId, allRoles ? '' : formationId) || posId;
        const selected = posId === selectedPosId ? ' selected' : '';
        options.push(`<option value="${escapeMatchHtml(posId)}"${selected}>${escapeMatchHtml(label)}</option>`);
    });
    return options.join('');
}

function getMatchSubsLogPlayerStorageKey(playerOrRef) {
    if (!playerOrRef) return '';
    if (typeof window.getPlayerStorageKey === 'function') {
        return window.getPlayerStorageKey(playerOrRef) || '';
    }
    if (typeof playerOrRef === 'string') return playerOrRef;
    return String(playerOrRef.id || playerOrRef.navn || '');
}

function cloneMatchSubsLogPosMap(lineup) {
    const next = {};
    Object.entries(lineup || {}).forEach(([posId, player]) => {
        next[posId] = player || null;
    });
    return next;
}

function getMatchSubsLogEditorMatch() {
    const matchId = window._matchSubsLogEditState?.matchId || window.activeDetailsId;
    return (window.activeMatches || []).find((item) => item.id === matchId) || null;
}

window.resolveLiveSubPositionsForFormation = function(match, sub, lineup) {
    const formationId = match
        ? (typeof getMatchGamePlanFormation === 'function' ? getMatchGamePlanFormation(match) : (match.formation || ''))
        : '';
    const mappedLineup = remapMatchGamePlanLineupSlotsForFormation(lineup || {}, formationId, { overwrite: true });
    const validIds = new Set(
        (formationId && typeof window.getMatchGamePlanFormationPositionIds === 'function')
            ? window.getMatchGamePlanFormationPositionIds(formationId)
            : Object.keys(mappedLineup || {})
    );
    const matchesRef = (player, ref) => {
        if (!player || !ref) return false;
        if (typeof window.playerRefMatches === 'function') return window.playerRefMatches(ref, player);
        return getMatchSubsLogPlayerStorageKey(player) === String(ref);
    };
    const findValidSlot = (ref) => {
        if (!ref || !mappedLineup) return '';
        return Object.keys(mappedLineup).find((posId) => (
            validIds.has(posId)
            && mappedLineup[posId]
            && matchesRef(mappedLineup[posId], ref)
        )) || '';
    };

    let posId = remapMatchGamePlanSlotIdForFormation(sub?.posId, formationId);
    let inPosId = remapMatchGamePlanSlotIdForFormation(sub?.inPosId || posId, formationId);
    if (posId && !validIds.has(posId)) {
        posId = findValidSlot(sub?.outId) || posId;
    }
    if (inPosId && !validIds.has(inPosId)) {
        inPosId = validIds.has(posId) ? posId : inPosId;
    }
    return { posId, inPosId };
};

function applyMatchSubsLogSubToPosMap(lineup, sub, match = getMatchSubsLogEditorMatch()) {
    if (!sub || !lineup) return lineup;
    const resolved = window.resolveLiveSubPositionsForFormation(match, sub, lineup);
    const outPos = String(resolved.posId || sub.posId || '').trim();
    const inPos = String(resolved.inPosId || sub.inPosId || outPos).trim();
    const inPlayer = typeof window.findPlayerByRef === 'function'
        ? window.findPlayerByRef(sub.inId)
        : null;
    if (!outPos || !inPlayer) return lineup;

    if (inPos === outPos) {
        lineup[outPos] = inPlayer;
        return lineup;
    }

    const fillSteps = getMatchSubsLogFillChainSteps(sub);
    lineup[outPos] = null;
    fillSteps.forEach((step) => {
        const fromPos = String(step.fromPos || '').trim();
        const toPos = String(step.toPos || '').trim();
        if (!fromPos || !toPos) return;
        const mover = lineup[fromPos]
            || (step.playerId && typeof window.findPlayerByRef === 'function'
                ? window.findPlayerByRef(step.playerId)
                : null);
        if (!mover) return;
        lineup[toPos] = mover;
        lineup[fromPos] = null;
    });
    lineup[inPos] = inPlayer;
    return lineup;
}

function matchSubsLogPlayerMatchesRef(player, ref) {
    if (!player || !ref) return false;
    if (typeof window.playerRefMatches === 'function') {
        return window.playerRefMatches(ref, player);
    }
    const key = getMatchSubsLogPlayerStorageKey(player);
    return Boolean(key && String(ref) === key);
}

function applyMatchSubsLogMoveToPosMap(lineup, move) {
    const aPos = String(move?.aPos || '').trim();
    const bPos = String(move?.bPos || '').trim();
    if (!aPos || !bPos || aPos === bPos) return lineup;
    const playerA = lineup[aPos] || null;
    const playerB = lineup[bPos] || null;
    // Hopp over korrupte/rokeringer som ikke matcher hvem som faktisk står på posisjonene
    // (samme kilde som lagoppstillingen brukeren ser).
    if (move?.aId && !matchSubsLogPlayerMatchesRef(playerA, move.aId)) return lineup;
    if (move?.bId && !matchSubsLogPlayerMatchesRef(playerB, move.bId)) return lineup;
    lineup[aPos] = playerB;
    lineup[bPos] = playerA;
    return lineup;
}

function getMatchSubsLogLineupBeforeCurrentEdit(match) {
    const edit = window._matchSubsLogEditState || {};

    // Live «nytt bytte»: bruk aktuelt live-brett (byttet er ikke lagret ennå).
    if (edit.mode === 'create-live' && window.liveLineup && typeof window.liveLineup === 'object') {
        return cloneMatchSubsLogPosMap(window.liveLineup);
    }

    const lineup = cloneMatchSubsLogPosMap(getMatchGamePlanLineup(match));
    const editMinute = parseMatchLiveSubMinute(
        document.getElementById('match-subs-log-edit-minute')?.value
    );

    const events = [];
    (Array.isArray(match?.liveSubstitutions) ? match.liveSubstitutions : []).forEach((sub, index) => {
        if (edit.kind === 'sub' && edit.mode !== 'create-live' && edit.index === index) return;
        events.push({
            minute: parseMatchLiveSubMinute(sub?.minute),
            order: index,
            type: 'sub',
            sub
        });
    });
    (Array.isArray(match?.liveLineupMoves) ? match.liveLineupMoves : []).forEach((move, index) => {
        if (edit.kind === 'move' && edit.index === index) return;
        events.push({
            minute: parseMatchLiveSubMinute(move?.minute),
            order: 1000 + index,
            type: 'move',
            move
        });
    });
    events
        .filter((event) => {
            if (event.minute < editMinute) return true;
            if (event.minute > editMinute) return false;
            if (edit.kind === 'sub' && event.type === 'sub') return event.order < edit.index;
            if (edit.kind === 'move' && event.type === 'move') return (event.order - 1000) < edit.index;
            return event.type === 'sub';
        })
        .sort((a, b) => (a.minute - b.minute) || (a.order - b.order))
        .forEach((event) => {
            if (event.type === 'sub') applyMatchSubsLogSubToPosMap(lineup, event.sub, match);
            else applyMatchSubsLogMoveToPosMap(lineup, event.move);
        });

    return lineup;
}

function syncMatchSubsLogDeleteBtnVisibility() {
    const deleteBtn = document.getElementById('matchSubsLogEditDeleteBtn');
    if (!deleteBtn) return;
    const hide = window._matchSubsLogEditState?.mode === 'create-live';
    deleteBtn.hidden = hide;
    deleteBtn.setAttribute('aria-hidden', hide ? 'true' : 'false');
}

function renderMatchSubsLogSubEditorBody(match, entry, { titleText = 'Rediger bytte' } = {}) {
    const modal = document.getElementById('matchSubsLogEditModal');
    const body = document.getElementById('matchSubsLogEditBody');
    const title = document.querySelector('#matchSubsLogEditTitle span');
    if (!modal || !body) return false;

    if (title) title.textContent = titleText;
    const minute = parseMatchLiveSubMinute(entry.minute);
    const outPos = entry.posId || '';
    const inPos = entry.inPosId || entry.posId || '';
    const fillSteps = getMatchSubsLogFillChainSteps(entry);
    const handoverHtml = typeof window.buildTacticalLiveHandoverHtml === 'function'
        ? window.buildTacticalLiveHandoverHtml({
            roles: entry.outRoles,
            offc: entry.outOffc,
            defc: entry.outDefc
        })
        : '';
    body.innerHTML = `
        <div class="match-subs-log-edit-lead">
            ${buildMatchSubsLogSubBoardHtml(entry.outId, entry.inId, minute, {
                editableMinute: true,
                editablePositions: true,
                outPos,
                inPos
            })}
        </div>
        ${handoverHtml ? `<div class="match-subs-log-handover">${handoverHtml}</div>` : ''}
        <div id="match-subs-log-fill-wrap" class="match-subs-log-fill-wrap" hidden>
            <div id="match-subs-log-fill-chain" class="match-subs-log-fill-chain" aria-label="Rokering"></div>
        </div>
    `;
    bindMatchSubsLogFillEditor(match, fillSteps);
    syncMatchSubsLogDeleteBtnVisibility();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    const minuteInput = document.getElementById('match-subs-log-edit-minute');
    if (minuteInput) {
        minuteInput.focus();
        minuteInput.select();
    }
    return true;
}

function buildMatchSubsLogSubRecordFromForm(base = {}) {
    const minuteRaw = document.getElementById('match-subs-log-edit-minute')?.value;
    const minute = String(Math.max(0, Math.min(130, Math.floor(Number(minuteRaw) || 0))));
    const posId = String(document.getElementById('match-subs-log-edit-out-pos')?.value || base.posId || '').trim();
    const inPosId = String(document.getElementById('match-subs-log-edit-in-pos')?.value || posId).trim();
    let fillChain = [];
    if (posId && inPosId && posId !== inPosId) {
        fillChain = collectMatchSubsLogFillChainFromForm();
        if (!fillChain.length) {
            alert('Velg hvor spilleren på inn-posisjonen skal flyttes, steg for steg til ut-posisjonen er fylt.');
            return null;
        }
        if (fillChain[0].toPos !== posId) {
            alert(`Rokeringen må ende med at noen fyller ut-posisjonen (${posId}).`);
            return null;
        }
        if (fillChain[fillChain.length - 1].fromPos !== inPosId) {
            alert(`Rokeringen må starte med spilleren på inn-posisjonen (${inPosId}).`);
            return null;
        }
    }
    const firstFill = fillChain[0] || null;
    return {
        ...base,
        minute,
        posId,
        inPosId,
        fillId: firstFill?.playerId || '',
        fillFromPos: firstFill?.fromPos || '',
        fillChain
    };
}

function getMatchSubsLogFillChainSteps(sub) {
    if (Array.isArray(sub?.fillChain) && sub.fillChain.length) {
        return sub.fillChain.map((step) => ({
            fromPos: step?.fromPos || '',
            toPos: step?.toPos || '',
            playerId: step?.playerId || step?.fillId || ''
        })).filter((step) => step.fromPos || step.toPos || step.playerId);
    }
    if (sub?.fillFromPos) {
        return [{
            fromPos: sub.fillFromPos,
            toPos: sub.posId || '',
            playerId: sub.fillId || ''
        }];
    }
    return [];
}

function buildMatchSubsLogVisualChainLinks(match, outPos, inPos, chosenToPositions = []) {
    const hole = String(outPos || '').trim();
    const start = String(inPos || '').trim();
    if (!hole || !start || hole === start) return [];

    const lineup = getMatchSubsLogLineupBeforeCurrentEdit(match);
    lineup[hole] = null;

    const links = [];
    const seenPlayers = new Set();
    let fromPos = start;
    let guard = 0;
    while (fromPos && fromPos !== hole && guard < 11) {
        guard += 1;
        const player = lineup[fromPos] || null;
        if (!player) break;
        const playerId = getMatchSubsLogPlayerStorageKey(player);
        if (!playerId || seenPlayers.has(playerId)) break;
        seenPlayers.add(playerId);

        const toPos = String(chosenToPositions[links.length] || '').trim();
        links.push({ playerId, fromPos, toPos });
        lineup[fromPos] = null;
        if (!toPos || toPos === hole) break;
        fromPos = toPos;
    }
    return links;
}

function getMatchSubsLogChosenToPositionsFromDom() {
    const host = document.getElementById('match-subs-log-fill-chain');
    if (!host) return [];
    return [...host.querySelectorAll('[data-fill-to-pos]')].map((select) => String(select.value || '').trim());
}

function buildMatchSubsLogChainNodeHtml(link, outPos, showArrowAfter) {
    const options = [];
    options.push(`<option value=""${link.toPos ? '' : ' selected'}>Velg</option>`);
    getMatchGamePlanKnownPositionIds().forEach((posId) => {
        if (posId === link.fromPos) return;
        const label = getMatchGamePlanPositionBadgeLabel(posId) || posId;
        const selected = posId === link.toPos ? ' selected' : '';
        options.push(`<option value="${escapeMatchHtml(posId)}"${selected}>${escapeMatchHtml(label)}</option>`);
    });
    return `
        <div class="match-subs-log-chain-node" data-fill-step data-from-pos="${escapeMatchHtml(link.fromPos)}" data-player-id="${escapeMatchHtml(link.playerId)}">
            ${buildMatchSubsLogPlayerCardHtml(link.playerId)}
            <select class="match-subs-log-board-pos" data-fill-to-pos aria-label="Flytt til posisjon">
                ${options.join('')}
            </select>
        </div>
        ${showArrowAfter ? `
            <span class="match-subs-log-chain-arrow" aria-hidden="true">
                <i class="fa-solid fa-caret-right"></i>
            </span>
        ` : ''}
    `;
}

function renderMatchSubsLogFillChain(match, chosenToPositions = null) {
    const wrap = document.getElementById('match-subs-log-fill-wrap');
    const host = document.getElementById('match-subs-log-fill-chain');
    if (!wrap || !host) return;

    const outPos = String(document.getElementById('match-subs-log-edit-out-pos')?.value || '').trim();
    const inPos = String(document.getElementById('match-subs-log-edit-in-pos')?.value || '').trim();
    const needsFill = Boolean(outPos && inPos && outPos !== inPos);
    wrap.hidden = !needsFill;
    if (!needsFill) {
        host.innerHTML = '';
        return;
    }

    const chosen = Array.isArray(chosenToPositions)
        ? chosenToPositions
        : getMatchSubsLogChosenToPositionsFromDom();
    const links = buildMatchSubsLogVisualChainLinks(match, outPos, inPos, chosen);
    host.innerHTML = links.map((link, index) => {
        const showArrow = Boolean(link.toPos && link.toPos !== outPos && links[index + 1]);
        return buildMatchSubsLogChainNodeHtml(link, outPos, showArrow);
    }).join('');
}

function bindMatchSubsLogFillEditor(match, initialSteps = []) {
    const wrap = document.getElementById('match-subs-log-fill-wrap');
    const host = document.getElementById('match-subs-log-fill-chain');
    if (!wrap || !host) return;

    const initialChosen = (Array.isArray(initialSteps) ? [...initialSteps] : [])
        .reverse()
        .map((step) => String(step?.toPos || '').trim());

    const refresh = (chosen = null) => {
        renderMatchSubsLogFillChain(match, chosen);
    };

    document.getElementById('match-subs-log-edit-out-pos')?.addEventListener('change', () => refresh([]));
    document.getElementById('match-subs-log-edit-in-pos')?.addEventListener('change', () => refresh([]));
    host.addEventListener('change', (event) => {
        if (!event.target.closest('[data-fill-to-pos]')) return;
        refresh();
    });

    refresh(initialChosen);
}

function collectMatchSubsLogFillChainFromForm() {
    const wrap = document.getElementById('match-subs-log-fill-wrap');
    if (!wrap || wrap.hidden) return [];
    const visual = [...wrap.querySelectorAll('[data-fill-step]')].map((node) => ({
        playerId: String(node.dataset.playerId || '').trim(),
        fromPos: String(node.dataset.fromPos || '').trim(),
        toPos: String(node.querySelector('[data-fill-to-pos]')?.value || '').trim()
    })).filter((step) => step.playerId && step.fromPos && step.toPos);
    return visual.reverse();
}

function refreshMatchLiveSubsLogUi(match) {
    const body = document.getElementById('kampdetaljer-bytter');
    if (!body) return;
    const currentView = body.dataset.subsView || body.querySelector('[data-subs-view-tab].is-active')?.dataset?.subsViewTab;
    if (currentView === 'bytter' || currentView === 'spilletid') {
        matchSubsPanelActiveView = currentView;
    }
    body.innerHTML = buildMatchSubsPanelBodyHtml(match);
    body.dataset.subsView = matchSubsPanelActiveView;
    const panel = body.closest('[data-match-panel="bytter"]');
    const badge = panel?.querySelector('.match-detail-section-badge');
    const count = getMatchLiveSubsLogEventCount(match);
    if (badge) {
        if (count > 0) {
            badge.hidden = false;
            badge.textContent = String(count);
            badge.setAttribute('aria-label', `${count} bytter`);
        } else {
            badge.hidden = true;
        }
    } else if (count > 0) {
        const heading = panel?.querySelector('.match-bench-heading');
        heading?.insertAdjacentHTML(
            'beforeend',
            `<span class="match-detail-section-badge" aria-label="${count} bytter">${count}</span>`
        );
    }
}
window.refreshMatchLiveSubsLogUi = refreshMatchLiveSubsLogUi;

window.closeMatchSubsLogEditor = function() {
    const state = window._matchSubsLogEditState;
    const wasCreateLive = state?.mode === 'create-live' && !state?.saved;
    const modal = document.getElementById('matchSubsLogEditModal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
    window._matchSubsLogEditState = null;
    syncMatchSubsLogDeleteBtnVisibility();
    if (wasCreateLive && typeof window.cancelLiveSubFromEditor === 'function') {
        window.cancelLiveSubFromEditor();
    }
};

window.openMatchSubsLogCreateFromLive = function(payload = {}) {
    const matchId = payload.matchId;
    const match = (window.activeMatches || []).find((m) => m.id === matchId);
    if (!match) return false;

    const outId = payload.outId || '';
    const inId = payload.inId || '';
    const posId = String(payload.posId || '').trim();
    const inPosId = String(payload.inPosId || posId).trim();
    if (!outId || !inId || !posId) return false;

    const existingCount = Array.isArray(match.liveSubstitutions) ? match.liveSubstitutions.length : 0;
    const entry = {
        minute: payload.minute != null && payload.minute !== '' ? String(payload.minute) : '0',
        posId,
        inPosId,
        outId,
        inId,
        fillId: '',
        fillFromPos: '',
        fillChain: [],
        outRoles: Array.isArray(payload.outRoles) ? [...payload.outRoles] : [],
        outOffc: Array.isArray(payload.outOffc) ? [...payload.outOffc] : [],
        outDefc: Array.isArray(payload.outDefc) ? [...payload.outDefc] : []
    };

    window._matchSubsLogEditState = {
        mode: 'create-live',
        kind: 'sub',
        index: existingCount,
        matchId: match.id,
        saved: false,
        draft: entry
    };

    return renderMatchSubsLogSubEditorBody(match, entry, { titleText: 'Nytt bytte' });
};

window.openMatchSubsLogEditor = function(kind, index, matchIdOverride) {
    const matchId = matchIdOverride
        || window.activeDetailsId
        || (typeof activeDetailsId !== 'undefined' ? activeDetailsId : null)
        || document.getElementById('tactical-match-select')?.value
        || null;
    const match = (window.activeMatches || []).find(m => m.id === matchId);
    if (!match) return;
    const idx = Math.floor(Number(index));
    if (!Number.isFinite(idx) || idx < 0) return;

    let entry = null;
    if (kind === 'sub') {
        entry = Array.isArray(match.liveSubstitutions) ? match.liveSubstitutions[idx] : null;
    } else if (kind === 'move') {
        entry = Array.isArray(match.liveLineupMoves) ? match.liveLineupMoves[idx] : null;
    } else if (kind === 'role') {
        entry = Array.isArray(match.liveRoleChanges) ? match.liveRoleChanges[idx] : null;
    }
    if (!entry) return;

    window._matchSubsLogEditState = { mode: 'edit', kind, index: idx, matchId: match.id };

    const modal = document.getElementById('matchSubsLogEditModal');
    const body = document.getElementById('matchSubsLogEditBody');
    const title = document.querySelector('#matchSubsLogEditTitle span');
    if (!modal || !body) return;

    const minute = parseMatchLiveSubMinute(entry.minute);
    if (kind === 'role') {
        if (title) title.textContent = 'Rediger gjør om';
        body.innerHTML = `
            <p class="match-subs-log-edit-lead">
                ${escapeMatchHtml(getMatchLiveSubPlayerLabel(entry.playerId))} · ${escapeMatchHtml(getMatchGamePlanPositionBadgeLabel(entry.fromRole || entry.slotId || ''))} → ${escapeMatchHtml(getMatchGamePlanPositionBadgeLabel(entry.toRole || ''))}
            </p>
            <label class="match-subs-log-edit-field">
                <span>Kampminutt</span>
                <input type="number" min="0" max="130" step="1" id="match-subs-log-edit-minute" value="${minute}">
            </label>
            <label class="match-subs-log-edit-field">
                <span>Ny posisjon</span>
                <select id="match-subs-log-edit-to-role">${getMatchSubsLogPositionOptionsHtml(entry.toRole || '', { allRoles: true })}</select>
            </label>
        `;
        syncMatchSubsLogDeleteBtnVisibility();
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        const minuteInput = document.getElementById('match-subs-log-edit-minute');
        if (minuteInput) {
            minuteInput.focus();
            minuteInput.select();
        }
        return;
    }
    if (kind === 'move') {
        if (title) title.textContent = 'Rediger rokering';
        body.innerHTML = `
            <p class="match-subs-log-edit-lead">
                ${escapeMatchHtml(getMatchLiveSubPlayerLabel(entry.aId))} ↔ ${escapeMatchHtml(getMatchLiveSubPlayerLabel(entry.bId))}
            </p>
            <label class="match-subs-log-edit-field">
                <span>Kampminutt</span>
                <input type="number" min="0" max="130" step="1" id="match-subs-log-edit-minute" value="${minute}">
            </label>
            <div class="match-subs-log-edit-row">
                <label class="match-subs-log-edit-field">
                    <span>Posisjon A</span>
                    <select id="match-subs-log-edit-a-pos">${getMatchSubsLogPositionOptionsHtml(entry.aPos || '')}</select>
                </label>
                <label class="match-subs-log-edit-field">
                    <span>Posisjon B</span>
                    <select id="match-subs-log-edit-b-pos">${getMatchSubsLogPositionOptionsHtml(entry.bPos || '')}</select>
                </label>
            </div>
        `;
        syncMatchSubsLogDeleteBtnVisibility();
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        const minuteInput = document.getElementById('match-subs-log-edit-minute');
        if (minuteInput) {
            minuteInput.focus();
            minuteInput.select();
        }
        return;
    }

    renderMatchSubsLogSubEditorBody(match, entry, { titleText: 'Rediger bytte' });
};

async function persistMatchSubsLogChange(match) {
    if (typeof window.saveMatchToDatabase !== 'function') {
        throw new Error('Kan ikke lagre');
    }
    const duration = typeof window.getMatchPlayingTimeDuration === 'function'
        ? window.getMatchPlayingTimeDuration(match)
        : Math.max(90, Math.floor(Number(match.liveDurationMinutes) || 0));
    match.liveDurationMinutes = duration;

    // Bytter-kortet er fasit for bytteloggen. Totale minutter styres av Spillerbørs
    // når den er lagret — ellers synk fra Live-bytter.
    if (match.minutesSource !== 'spillerbors' && typeof window.computeLiveMinutesPlayed === 'function') {
        match.minutesPlayed = window.computeLiveMinutesPlayed(match, match.liveSubstitutions, duration);
        match.minutesSource = 'live';
    }

    // Posisjonsfordeling følger alltid bytteloggen (Live/Bytter-kortet).
    if (typeof window.computeLivePositionMinutes === 'function') {
        match.positionMinutes = window.computeLivePositionMinutes(match, duration);
        match.positionMinutesSource = 'live';
    }

    await window.saveMatchToDatabase(match);

    // Live er en live-versjon av bytteloggen — synk brettet når fasiten endres.
    if (typeof window.applyMatchSubsLogToLiveBoard === 'function') {
        return Boolean(window.applyMatchSubsLogToLiveBoard(match));
    }
    return false;
}

window.saveMatchSubsPanel = async function() {
    const match = (window.activeMatches || []).find(m => m.id === (window.activeDetailsId || activeDetailsId));
    if (!match) return;

    try {
        const liveSynced = await persistMatchSubsLogChange(match);
        refreshMatchLiveSubsLogUi(match);
        setMatchDetailFeedback(
            '[data-subs-save-state]',
            liveSynced ? 'Bytter lagret · Live oppdatert' : 'Bytter lagret',
            'success',
            4000
        );
    } catch (error) {
        console.error('Kunne ikke lagre bytter:', error);
        setMatchDetailFeedback('[data-subs-save-state]', 'Kunne ikke lagre', 'error', 5000);
    }
};

window.saveMatchSubsLogEntry = async function() {
    const state = window._matchSubsLogEditState;
    if (!state) return;
    const match = (window.activeMatches || []).find(m => m.id === state.matchId);
    if (!match) return;

    if (state.mode === 'create-live' && state.kind === 'sub') {
        const draft = state.draft || {};
        const subRecord = buildMatchSubsLogSubRecordFromForm({
            outId: draft.outId,
            inId: draft.inId,
            outRoles: Array.isArray(draft.outRoles) ? [...draft.outRoles] : [],
            outOffc: Array.isArray(draft.outOffc) ? [...draft.outOffc] : [],
            outDefc: Array.isArray(draft.outDefc) ? [...draft.outDefc] : []
        });
        if (!subRecord) return;

        try {
            if (typeof window.commitLiveSubFromEditor !== 'function') {
                throw new Error('Live-commit mangler');
            }
            const ok = await window.commitLiveSubFromEditor(subRecord);
            if (!ok) return;
            state.saved = true;
            window.closeMatchSubsLogEditor();
            refreshMatchLiveSubsLogUi(match);
            setMatchDetailFeedback('[data-subs-save-state]', 'Bytte lagret · Live oppdatert', 'success', 4000);
        } catch (error) {
            console.error('Kunne ikke lagre Live-bytte:', error);
            alert('Kunne ikke lagre byttet.');
        }
        return;
    }

    if (state.kind === 'sub') {
        const list = Array.isArray(match.liveSubstitutions) ? [...match.liveSubstitutions] : [];
        const entry = list[state.index];
        if (!entry) return;
        const updated = buildMatchSubsLogSubRecordFromForm(entry);
        if (!updated) return;
        list[state.index] = updated;
        match.liveSubstitutions = list;
    } else if (state.kind === 'move') {
        const minuteRaw = document.getElementById('match-subs-log-edit-minute')?.value;
        const minute = String(Math.max(0, Math.min(130, Math.floor(Number(minuteRaw) || 0))));
        const list = Array.isArray(match.liveLineupMoves) ? [...match.liveLineupMoves] : [];
        const entry = list[state.index];
        if (!entry) return;
        const aPos = String(document.getElementById('match-subs-log-edit-a-pos')?.value || entry.aPos || '').trim();
        const bPos = String(document.getElementById('match-subs-log-edit-b-pos')?.value || entry.bPos || '').trim();
        if (!aPos || !bPos || aPos === bPos) {
            alert('Velg to ulike posisjoner for rokeringen.');
            return;
        }
        list[state.index] = {
            ...entry,
            minute,
            aPos,
            bPos
        };
        match.liveLineupMoves = list;
    } else if (state.kind === 'role') {
        const minuteRaw = document.getElementById('match-subs-log-edit-minute')?.value;
        const minute = String(Math.max(0, Math.min(130, Math.floor(Number(minuteRaw) || 0))));
        const list = Array.isArray(match.liveRoleChanges) ? [...match.liveRoleChanges] : [];
        const entry = list[state.index];
        if (!entry) return;
        const toRole = String(document.getElementById('match-subs-log-edit-to-role')?.value || entry.toRole || '').trim();
        if (!toRole) {
            alert('Velg ny posisjon.');
            return;
        }
        list[state.index] = {
            ...entry,
            minute,
            toRole
        };
        match.liveRoleChanges = list;
    } else {
        return;
    }

    try {
        const liveSynced = await persistMatchSubsLogChange(match);
        window.closeMatchSubsLogEditor();
        refreshMatchLiveSubsLogUi(match);
        setMatchDetailFeedback(
            '[data-subs-save-state]',
            liveSynced ? 'Bytte lagret · Live oppdatert' : 'Bytte lagret',
            'success',
            4000
        );
    } catch (error) {
        console.error('Kunne ikke lagre bytte:', error);
        alert('Kunne ikke lagre byttet.');
    }
};

window.deleteMatchSubsLogEntry = async function() {
    const state = window._matchSubsLogEditState;
    if (!state || state.mode === 'create-live') return;
    const match = (window.activeMatches || []).find(m => m.id === state.matchId);
    if (!match) return;
    if (!confirm('Slette denne raden fra bytteloggen?')) return;

    if (state.kind === 'sub') {
        const list = Array.isArray(match.liveSubstitutions) ? [...match.liveSubstitutions] : [];
        if (!list[state.index]) return;
        list.splice(state.index, 1);
        match.liveSubstitutions = list;
    } else if (state.kind === 'move') {
        const list = Array.isArray(match.liveLineupMoves) ? [...match.liveLineupMoves] : [];
        if (!list[state.index]) return;
        list.splice(state.index, 1);
        match.liveLineupMoves = list;
    } else if (state.kind === 'role') {
        const list = Array.isArray(match.liveRoleChanges) ? [...match.liveRoleChanges] : [];
        if (!list[state.index]) return;
        list.splice(state.index, 1);
        match.liveRoleChanges = list;
    } else {
        return;
    }

    try {
        const liveSynced = await persistMatchSubsLogChange(match);
        window.closeMatchSubsLogEditor();
        refreshMatchLiveSubsLogUi(match);
        setMatchDetailFeedback(
            '[data-subs-save-state]',
            liveSynced ? 'Bytte slettet · Live oppdatert' : 'Bytte slettet',
            'success',
            4000
        );
    } catch (error) {
        console.error('Kunne ikke slette bytte:', error);
        alert('Kunne ikke slette byttet.');
    }
};

function getMatchStoredPositionMinutesMap(match, player) {
    if (!match?.positionMinutes || !player) return null;
    const raw = window.getPlayerRefMapValue?.(match.positionMinutes, player, null);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const cleaned = {};
    Object.entries(raw).forEach(([posId, mins]) => {
        const key = String(posId || '').trim();
        if (!key) return;
        cleaned[key] = Math.max(0, Math.floor(Number(mins) || 0));
    });
    return Object.keys(cleaned).length ? cleaned : null;
}

function resolveMatchLiveDurationForPositions(match) {
    const stored = Math.max(0, Math.floor(Number(match?.liveDurationMinutes) || 0));
    if (stored > 0) return stored;
    if (typeof window.resolveMatchLiveDurationMinutes === 'function') {
        const resolved = Math.max(0, Math.floor(Number(window.resolveMatchLiveDurationMinutes(match)) || 0));
        if (resolved > 0) return resolved;
    }
    const moveMax = (Array.isArray(match?.liveLineupMoves) ? match.liveLineupMoves : []).reduce(
        (max, move) => Math.max(max, parseMatchLiveSubMinute(move?.minute)),
        0
    );
    const roleMax = (Array.isArray(match?.liveRoleChanges) ? match.liveRoleChanges : []).reduce(
        (max, change) => Math.max(max, parseMatchLiveSubMinute(change?.minute)),
        0
    );
    return Math.max(moveMax, roleMax);
}

function getMatchLiveComputedPositionMinutesMap(match, player) {
    if (!match || !player || typeof window.computeLivePositionMinutes !== 'function') return {};
    const duration = typeof window.getMatchPlayingTimeDuration === 'function'
        ? window.getMatchPlayingTimeDuration(match)
        : Math.max(90, Math.floor(Number(match.liveDurationMinutes) || 0));
    const all = window.computeLivePositionMinutes(match, duration) || {};
    const key = typeof window.getPlayerStorageKey === 'function'
        ? window.getPlayerStorageKey(player)
        : (player.id || player.navn || '');
    const byKey = key && all[key] && typeof all[key] === 'object' ? all[key] : null;
    if (byKey) return byKey;
    if (player.id && all[player.id] && typeof all[player.id] === 'object') return all[player.id];
    if (player.navn && all[player.navn] && typeof all[player.navn] === 'object') return all[player.navn];
    return {};
}

function countPositivePositionEntries(posMap) {
    if (!posMap || typeof posMap !== 'object') return 0;
    return Object.values(posMap).filter((mins) => Math.max(0, Math.floor(Number(mins) || 0)) > 0).length;
}

function scaleMatchPositionMinutesMap(posMap, totalMinutes) {
    const cleaned = {};
    Object.entries(posMap || {}).forEach(([posId, mins]) => {
        const key = String(posId || '').trim();
        const value = Math.max(0, Math.floor(Number(mins) || 0));
        if (!key || value <= 0) return;
        cleaned[key] = value;
    });
    const keys = Object.keys(cleaned);
    if (!keys.length) return {};
    const target = Math.max(0, Math.floor(Number(totalMinutes) || 0));
    if (target <= 0) return cleaned;
    const sum = keys.reduce((acc, key) => acc + cleaned[key], 0);
    if (sum <= 0 || sum === target) return cleaned;
    let allocated = 0;
    const scaled = {};
    keys.forEach((key, index) => {
        if (index === keys.length - 1) {
            scaled[key] = Math.max(0, target - allocated);
            return;
        }
        const next = Math.max(0, Math.round((cleaned[key] / sum) * target));
        scaled[key] = next;
        allocated += next;
    });
    return scaled;
}

function getMatchLiveComputedPositionStints(match, player) {
    if (!match || !player || typeof window.computeLivePositionStints !== 'function') return [];
    const duration = typeof window.getMatchPlayingTimeDuration === 'function'
        ? window.getMatchPlayingTimeDuration(match)
        : Math.max(90, Math.floor(Number(match.liveDurationMinutes) || 0));
    const all = window.computeLivePositionStints(match, duration) || {};
    const key = typeof window.getPlayerStorageKey === 'function'
        ? window.getPlayerStorageKey(player)
        : (player.id || player.navn || '');
    if (key && Array.isArray(all[key])) return all[key];
    if (player.id && Array.isArray(all[player.id])) return all[player.id];
    if (player.navn && Array.isArray(all[player.navn])) return all[player.navn];
    return [];
}

function getMatchPlayerPositionMinutesMap(match, player) {
    if (!match || !player) return {};

    const stored = getMatchStoredPositionMinutesMap(match, player);
    const live = getMatchLiveComputedPositionMinutesMap(match, player);
    const liveCount = countPositivePositionEntries(live);

    // Byttelogg-replay er fasit for posisjoner når den gir data (unngå stale lagret feil,
    // f.eks. feil DM-minutter etter ustabil same-minute sort).
    if (liveCount > 0) return live;
    if (stored) return stored;
    return {};
}

function getPlayerMatchPlayedPositionIds(match, player) {
    if (!match || !player) return [];

    const positionMinutes = getMatchPlayerPositionMinutesMap(match, player);
    const entries = Object.entries(positionMinutes);
    if (entries.length) {
        return entries
            .sort((a, b) => Number(b[1]) - Number(a[1]) || compareMatchGamePlanPositions(a[0], b[0]))
            .map(([posId]) => posId);
    }

    const positions = [];
    const seen = new Set();
    const add = (posId) => {
        const key = String(posId || '').trim();
        if (!key || seen.has(key)) return;
        seen.add(key);
        positions.push(key);
    };

    add(getPlayerMatchLineupPositionId(match, player));

    const subs = Array.isArray(match.liveSubstitutions) ? match.liveSubstitutions : [];
    subs
        .slice()
        .sort((a, b) => parseMatchLiveSubMinute(a?.minute) - parseMatchLiveSubMinute(b?.minute))
        .forEach((sub) => {
            if (!(sub?.inId && window.playerRefMatches(sub.inId, player))) return;
            add(sub.inPosId || sub.posId);
        });

    const moves = Array.isArray(match.liveLineupMoves) ? match.liveLineupMoves : [];
    moves.forEach((move) => {
        if (move?.aId && window.playerRefMatches(move.aId, player) && move.bPos) add(move.bPos);
        if (move?.bId && window.playerRefMatches(move.bId, player) && move.aPos) add(move.aPos);
    });

    return positions;
}

function getPlayerMatchPlayedPositionId(match, player) {
    const positionMinutes = getMatchPlayerPositionMinutesMap(match, player);
    const best = Object.entries(positionMinutes)
        .filter(([, mins]) => Number(mins) > 0)
        .sort((a, b) => Number(b[1]) - Number(a[1]) || compareMatchGamePlanPositions(a[0], b[0]))[0];
    if (best?.[0]) return normalizeMatchGamePlanStatsPositionId(best[0]);

    const startPosId = getPlayerMatchLineupPositionId(match, player);
    if (startPosId) return normalizeMatchGamePlanStatsPositionId(startPosId);
    const positions = getPlayerMatchPlayedPositionIds(match, player);
    return positions.length ? normalizeMatchGamePlanStatsPositionId(positions[0]) : '';
}

function getMatchPlayerSubInPositionId(match, player) {
    if (!match || !player) return '';
    const subs = Array.isArray(match.liveSubstitutions) ? match.liveSubstitutions : [];
    let subPosId = '';
    subs
        .slice()
        .sort((a, b) => parseMatchLiveSubMinute(a?.minute) - parseMatchLiveSubMinute(b?.minute))
        .forEach((sub) => {
            if (!(sub?.inId && window.playerRefMatches(sub.inId, player))) return;
            subPosId = String(sub.inPosId || sub.posId || '').trim();
        });
    return subPosId;
}

function getMatchPlayerPositionAssignment(match, player) {
    if (!match?.positionAssignments || !player) return null;
    const raw = window.getPlayerRefMapValue?.(match.positionAssignments, player, null);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const primary = String(raw.primary || raw.pos1 || '').trim();
    if (!primary) return null;
    return {
        primary,
        secondary: '',
        secondaryFrom: ''
    };
}

function getMatchPlayerSpillerborsPosId(match, player) {
    if (!match || !player) return '';
    const assignment = getMatchPlayerPositionAssignment(match, player);
    if (assignment?.primary) return assignment.primary;

    const subInPosId = getMatchPlayerSubInPositionId(match, player);
    if (subInPosId) return subInPosId;

    return getPlayerMatchLineupPositionId(match, player) || '';
}

function buildPlayerPositionMatchStats(player, options = {}) {
    const byPos = new Map();
    if (!player) return [];

    const yearFilter = options.yearFilter;
    const yearNum = yearFilter != null && yearFilter !== '' && yearFilter !== 'alle'
        ? Number(yearFilter)
        : null;

    (window.activeMatches || []).forEach((match) => {
        const seasonTeam = typeof window.getPlayerTeamForYear === 'function'
            ? window.getPlayerTeamForYear(player, yearFilter)
            : (player.spillerLag || '');
        if (!match || match.matchGroup !== seasonTeam) return;
        if (typeof window.isTreningskamp === 'function' && window.isTreningskamp(match)) return;
        if (typeof window.matchHasPlayedResult === 'function' && !window.matchHasPlayedResult(match)) return;
        if (typeof window.isHistoricalActivity === 'function' && !window.isHistoricalActivity(match)) return;
        if (!window.isPlayerAttending?.(match.attendance, player)) return;
        if (yearNum != null && Number.isFinite(yearNum)) {
            const matchYear = match?.date ? new Date(match.date).getFullYear() : NaN;
            if (matchYear !== yearNum) return;
        }

        const primaryPosId = getPlayerMatchPlayedPositionId(match, player);
        if (!primaryPosId) return;

        const posMinutesMap = getMatchPlayerPositionMinutesMap(match, player);
        const hasPosMinutes = countPositivePositionEntries(posMinutesMap) > 0;
        const totalMinutesRaw = typeof window.getMatchPlayerMinutesForSpillerbors === 'function'
            ? window.getMatchPlayerMinutesForSpillerbors(match, player)
            : window.getPlayerRefMapValue?.(match.minutesPlayed, player, null);
        const totalMinutes = Math.max(0, Math.floor(Number(totalMinutesRaw) || 0));

        const ensureRow = (posId) => {
            if (!byPos.has(posId)) {
                byPos.set(posId, {
                    posId,
                    label: getMatchGamePlanPositionLabel(posId),
                    matches: 0,
                    points: 0,
                    goals: 0,
                    assists: 0,
                    bb: 0,
                    minutes: 0,
                    ratingsSum: 0,
                    ratingsCount: 0,
                    entries: []
                });
            }
            return byPos.get(posId);
        };

        const row = ensureRow(normalizeMatchGamePlanStatsPositionId(primaryPosId));
        const statsPosId = normalizeMatchGamePlanStatsPositionId(primaryPosId);
        const primaryMinutes = hasPosMinutes
            ? Math.max(
                0,
                Math.floor(Number(posMinutesMap[primaryPosId]) || Number(posMinutesMap[statsPosId]) || 0)
            )
            : totalMinutes;
        if (primaryMinutes > 0) row.minutes += primaryMinutes;

        const points = typeof window.calculatePlayerMatchPoints === 'function'
            ? (Number(window.calculatePlayerMatchPoints(match, player)) || 0)
            : 0;
        const ratingRaw = window.getPlayerRefMapValue?.(match.ratings, player, 0);
        const rating = Math.max(0, Math.floor(Number(ratingRaw) || 0));

        row.matches += 1;
        row.points += points;
        row.goals += Number(window.getPlayerRefMapValue?.(match.scorers, player, 0)) || 0;
        row.assists += Number(window.getPlayerRefMapValue?.(match.assists, player, 0)) || 0;
        if (window.motmMatchesPlayer?.(match.motm, player)) row.bb += 1;
        if (rating > 0) {
            row.ratingsSum += rating;
            row.ratingsCount += 1;
        }
        row.entries.push({
            date: match.date,
            points,
            rating
        });
    });

    return [...byPos.values()].sort((a, b) => (
        b.matches - a.matches
        || b.points - a.points
        || b.minutes - a.minutes
        || compareMatchGamePlanPositions(a.posId, b.posId)
    ));
}

function getMatchGamePlanPlayerSeasonStat(player, yearFilter) {
    if (!player?.navn || typeof window.buildPlayerStatsData !== 'function') {
        return {
            totalScore: 0,
            form: 0,
            oppmotePct: 0,
            disiplinScore: 0,
            kampSharePct: 0,
            bestKampbonus: 0,
            formParts: { oppm: 0, dis: 0, recentRedCardPenalty: 0 }
        };
    }
    const year = yearFilter && typeof yearFilter === 'object'
        ? (typeof window.getActivitySeasonYear === 'function' ? window.getActivitySeasonYear(yearFilter) : null)
        : (yearFilter != null && yearFilter !== '' && yearFilter !== 'alle'
            ? Number(yearFilter)
            : (typeof window.getActivitySeasonYear === 'function' ? window.getActivitySeasonYear(null) : null));
    const rows = window.buildPlayerStatsData(
        Number.isFinite(year)
            ? { applyYearFilter: true, yearFilter: year }
            : {}
    );
    const row = (rows || []).find(stat => stat.navn === player.navn);
    const formParts = typeof window.getPlayerFormComponents === 'function'
        ? window.getPlayerFormComponents(player.navn, Number.isFinite(year) ? { yearFilter: year } : {})
        : { total: 0, oppm: 0, dis: 0, recentRedCardPenalty: 0 };
    const bestKampbonus = (rows || []).reduce((max, stat) => {
        if (!stat || !stat.attendedMatches) return max;
        return Math.max(max, Number(stat.kampbonus) || 0);
    }, 0);
    return {
        totalScore: Number(row?.totalScore) || 0,
        form: Number(formParts.total) || 0,
        oppmotePct: Number(row?.oppmotePct) || 0,
        disiplinScore: Number(row?.disiplinScore) || 0,
        kampSharePct: Number(row?.kampSharePct) || 0,
        bestKampbonus,
        formParts: {
            oppm: Number(formParts.oppm) || 0,
            dis: Number(formParts.dis) || 0,
            recentRedCardPenalty: Number(formParts.recentRedCardPenalty) || 0
        }
    };
}

function computeMatchGamePlanPositionForm(entries) {
    const recent = [...(entries || [])]
        .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
        .slice(0, 5);
    if (!recent.length) return 0;

    let weightedPoints = 0;
    let totalWeight = 0;
    recent.forEach((entry, index) => {
        const weight = recent.length - index;
        weightedPoints += (Number(entry.points) || 0) * weight;
        totalWeight += weight;
    });
    const snitt = totalWeight > 0 ? weightedPoints / totalWeight : 0;
    // Posisjonsform bruker sesongens kampbidrag, skalert 5 ≈ 0 og 40 ≈ 100.
    return Math.round(Math.max(0, Math.min(100, ((snitt - 5) / 35) * 100)));
}

function computeMatchGamePlanPositionSeason(row, seasonStat) {
    if (!row?.matches) return 0;
    const snittBidrag = row.points / row.matches;
    const snittBors = row.ratingsCount > 0 ? row.ratingsSum / row.ratingsCount : 0;
    const bestKampbonus = Number(seasonStat?.bestKampbonus) || 0;
    const kampbidragScore = bestKampbonus > 0
        ? (snittBidrag / bestKampbonus) * 100
        : 0;
    const borsScore = snittBors > 0
        ? Math.max(0, Math.min(100, snittBors * 10))
        : 0;
    // Sesong på posisjon fra snitt bidrag + snitt børs.
    return Math.round((
        (kampbidragScore * 0.67) +
        (borsScore * 0.33)
    ) * 10) / 10;
}

window.buildPlayerPositionMatchStats = buildPlayerPositionMatchStats;
window.getMatchGamePlanPlayerSeasonStat = getMatchGamePlanPlayerSeasonStat;
window.computeMatchGamePlanPositionForm = computeMatchGamePlanPositionForm;
window.computeMatchGamePlanPositionSeason = computeMatchGamePlanPositionSeason;
window.formatMatchGamePlanXp = formatMatchGamePlanXp;
window.getMatchGamePlanPositionLabel = getMatchGamePlanPositionLabel;
window.getMatchGamePlanPositionBadgeLabel = getMatchGamePlanPositionBadgeLabel;
window.getPlayerMatchPlayedPositionId = getPlayerMatchPlayedPositionId;
window.getPlayerMatchPlayedPositionIds = getPlayerMatchPlayedPositionIds;
window.getMatchGamePlanFormationPositionIds = getMatchGamePlanFormationPositionIds;
window.getMatchGamePlanFormationPositions = getMatchGamePlanFormationPositions;
window.getMatchGamePlanFormationIds = function() {
    return Object.keys(matchGamePlanFormations);
};
window.remapMatchGamePlanSlotIdForFormation = remapMatchGamePlanSlotIdForFormation;
window.remapMatchGamePlanLineupSlotsForFormation = remapMatchGamePlanLineupSlotsForFormation;

function getMatchGamePlanSnittBidrag(row) {
    const matches = Number(row?.matches) || 0;
    if (matches <= 0) return 0;
    return (Number(row.points) || 0) / matches;
}

function getMatchGamePlanXpValue(row) {
    const matches = Number(row?.matches) || 0;
    if (matches <= 0) return 0;
    return ((Number(row.goals) || 0) + (Number(row.assists) || 0)) / matches;
}

function compareMatchGamePlanPositionRowsByBidrag(a, b) {
    return (
        getMatchGamePlanSnittBidrag(b) - getMatchGamePlanSnittBidrag(a)
        || getMatchGamePlanXpValue(b) - getMatchGamePlanXpValue(a)
        || (Number(b.matches) || 0) - (Number(a.matches) || 0)
        || compareMatchGamePlanPositions(a.posId, b.posId)
    );
}

function getMatchGamePlanMatchOpponentLabel(match) {
    return String(match?.opponent || '').trim() || 'Kamp';
}

function getMatchGamePlanPlayerRecentStartBench(player, currentMatch, limit = 8) {
    const teamName = currentMatch?.matchGroup || player?.spillerLag || '';
    if (!player || !teamName) return [];

    const currentMatchId = currentMatch?.id || null;
    const currentMatchDate = currentMatch?.date ? new Date(currentMatch.date) : null;
    if (currentMatchDate) currentMatchDate.setHours(0, 0, 0, 0);

    return (window.activeMatches || [])
        .filter((match) => {
            if (!match || (currentMatchId && match.id === currentMatchId)) return false;
            if (match.matchGroup !== teamName) return false;
            if (!isMatchPlayedForStartBenchStats(match)) return false;
            if (!matchHasSavedLineup(match)) return false;
            if (typeof window.isHistoricalActivity === 'function' && !window.isHistoricalActivity(match)) return false;
            if (typeof window.isPlayerOnRosterForActivity === 'function' && !window.isPlayerOnRosterForActivity(player, match)) return false;
            if (typeof window.hasRegisteredAttendance === 'function' && !window.hasRegisteredAttendance(match.attendance)) return false;
            if (currentMatchDate && match.date) {
                const matchDate = new Date(match.date);
                matchDate.setHours(0, 0, 0, 0);
                if (matchDate >= currentMatchDate) return false;
            }
            return true;
        })
        .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
        .slice(0, limit)
        .reverse()
        .map((match) => {
            const attended = Boolean(window.isPlayerAttending?.(match.attendance, player));
            const started = attended && isPlayerInSavedStartingLineup(match, player);
            const status = !attended ? 'out' : (started ? 'start' : 'bench');
            const mark = status === 'start' ? 'S' : (status === 'bench' ? 'B' : '–');
            const statusLabel = status === 'start' ? 'Start' : (status === 'bench' ? 'Benk' : 'Ikke i tropp');
            const dateLabel = typeof window.formatStatsShortDate === 'function'
                ? window.formatStatsShortDate(match.date)
                : (match.date || '–');
            const opponent = getMatchGamePlanMatchOpponentLabel(match);
            return {
                id: match.id,
                dateLabel,
                opponent,
                status,
                mark,
                title: `${dateLabel} · ${opponent} · ${statusLabel}`
            };
        });
}

function buildMatchGamePlanInsightStartBenchRowHtml(player, match) {
    const rows = getMatchGamePlanPlayerRecentStartBench(player, match, 8);
    if (!rows.length) {
        return `
            <div class="match-game-plan-insight-trainings">
                <span class="match-game-plan-insight-trainings-label">Start / benk</span>
                <p class="match-game-plan-insight-trainings-empty">Ingen start eller benk registrert ennå.</p>
            </div>
        `;
    }

    return `
        <div class="match-game-plan-insight-trainings">
            <span class="match-game-plan-insight-trainings-label">Start / benk</span>
            <div class="match-game-plan-insight-trainings-row" aria-label="De 8 siste start eller benk">
                ${rows.map((row) => `
                    <span
                        class="match-game-plan-insight-training is-${escapeMatchHtml(row.status)}"
                        title="${escapeMatchHtml(row.title)}"
                    >
                        <span class="match-game-plan-insight-training-date">${escapeMatchHtml(row.dateLabel)}</span>
                        <span class="match-game-plan-insight-training-mark">${escapeMatchHtml(row.mark)}</span>
                    </span>
                `).join('')}
            </div>
        </div>
    `;
}

function getMatchGamePlanPlayerRecentTrainings(player, limit = 8) {
    const teamName = player?.spillerLag || '';
    if (!player || !teamName) return [];

    return (window.activeEvents || [])
        .filter((event) => {
            if (!event || event.team !== teamName) return false;
            if (event.type !== 'Trening') return false;
            if (typeof window.isHistoricalActivity === 'function' && !window.isHistoricalActivity(event)) return false;
            if (typeof window.isPlayerOnRosterForActivity === 'function' && !window.isPlayerOnRosterForActivity(player, event)) return false;
            if (typeof window.hasRegisteredAttendance === 'function' && !window.hasRegisteredAttendance(event.attendance)) return false;
            if (typeof window.isMandatoryTraining === 'function' && !window.isMandatoryTraining(event)) return false;
            return true;
        })
        .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
        .slice(0, limit)
        .reverse()
        .map((event) => {
            const attended = Boolean(window.isPlayerAttending?.(event.attendance, player));
            const dateLabel = typeof window.formatStatsShortDate === 'function'
                ? window.formatStatsShortDate(event.date)
                : (event.date || '–');
            return {
                id: event.id,
                dateLabel,
                attended,
                title: event.title || 'Trening'
            };
        });
}

function buildMatchGamePlanInsightTrainingRowHtml(player) {
    const rows = getMatchGamePlanPlayerRecentTrainings(player, 8);
    if (!rows.length) {
        return `
            <div class="match-game-plan-insight-trainings">
                <span class="match-game-plan-insight-trainings-label">Trening</span>
                <p class="match-game-plan-insight-trainings-empty">Ingen treningsoppmøte registrert ennå.</p>
            </div>
        `;
    }

    return `
        <div class="match-game-plan-insight-trainings">
            <span class="match-game-plan-insight-trainings-label">Trening</span>
            <div class="match-game-plan-insight-trainings-row" aria-label="Oppmøte på de 8 siste treningene">
                ${rows.map((row) => `
                    <span
                        class="match-game-plan-insight-training ${row.attended ? 'is-attended' : 'is-missed'}"
                        title="${escapeMatchHtml(`${row.dateLabel} · ${row.title} · ${row.attended ? 'Møtt' : 'Ikke møtt'}`)}"
                    >
                        <span class="match-game-plan-insight-training-date">${escapeMatchHtml(row.dateLabel)}</span>
                        <span class="match-game-plan-insight-training-mark">${row.attended ? 'M' : '–'}</span>
                    </span>
                `).join('')}
            </div>
        </div>
    `;
}

function buildMatchGamePlanPlayerInsightHtml(player, match) {
    const season = getMatchGamePlanPlayerSeasonStat(player, match);
    const positionRows = [...(buildPlayerPositionMatchStats(player) || [])]
        .sort(compareMatchGamePlanPositionRowsByBidrag);

    const tableBody = positionRows.length
        ? positionRows.map((row) => {
            const maText = (row.goals > 0 || row.assists > 0)
                ? `${row.goals}/${row.assists}`
                : '—';
            const pointsText = row.matches > 0
                ? (Math.round((row.points / row.matches) * 10) / 10)
                : 0;
            const formValue = computeMatchGamePlanPositionForm(row.entries);
            const seasonValue = computeMatchGamePlanPositionSeason(row, season);
            const formText = formValue > 0 ? String(formValue) : '—';
            const seasonText = seasonValue > 0
                ? (Math.round(seasonValue * 10) / 10).toFixed(1)
                : '—';
            const xpText = formatMatchGamePlanXp(row.goals, row.assists, row.matches);
            return `
                <tr>
                    <td class="match-game-plan-insight-pos">
                        <span class="match-game-plan-insight-pos-code">${escapeMatchHtml(getMatchGamePlanPositionBadgeLabel(row.posId))}</span>
                    </td>
                    <td>${row.matches}</td>
                    <td>${pointsText}</td>
                    <td>${maText}</td>
                    <td>${escapeMatchHtml(xpText)}</td>
                    <td>${escapeMatchHtml(formText)}</td>
                    <td>${escapeMatchHtml(seasonText)}</td>
                </tr>
            `;
        }).join('')
        : `
            <tr>
                <td colspan="7" class="match-game-plan-insight-empty-cell">
                    Ingen registrerte kampposisjoner ennå.
                </td>
            </tr>
        `;

    return `
        <div class="match-game-plan-player-insight">
            <div class="match-game-plan-insight-table-wrap">
                <table class="match-game-plan-insight-table">
                    <thead>
                        <tr>
                            <th>Pos</th>
                            <th title="Antall kamper">K</th>
                            <th title="Snitt kampbidrag" aria-sort="descending">Bidrag</th>
                            <th title="Mål / Assist">M/A</th>
                            <th title="Mål+assist per kamp">XP</th>
                            <th title="Form fra snitt på posisjonen (siste 5)">Form</th>
                            <th title="Sesongscore fra snitt på posisjonen">Sesong</th>
                        </tr>
                    </thead>
                    <tbody>${tableBody}</tbody>
                </table>
            </div>

            ${buildMatchGamePlanInsightStartBenchRowHtml(player, match)}
            ${buildMatchGamePlanInsightTrainingRowHtml(player)}

            ${String(player?.utviklingsmoment || '').trim() ? `
                <div class="match-game-plan-insight-moment">
                    <span class="match-game-plan-insight-moment-label">Utviklingsmoment</span>
                    <p class="match-game-plan-insight-moment-text">${escapeMatchHtml(String(player.utviklingsmoment).trim())}</p>
                </div>
            ` : ''}
        </div>
    `;
}

window.openMatchGamePlanBenchPlayerSelect = function(matchId, playerId) {
    const match = (window.activeMatches || []).find(item => item.id === matchId);
    const player = match ? findMatchGamePlanPlayerById(match, playerId) : null;
    if (!match || !player) return;

    const modal = document.getElementById('tacticalPlayerModal');
    const list = document.getElementById('tactical-player-list');
    const label = document.getElementById('tactical-pos-label');
    const title = modal?.querySelector('h3');
    if (!modal || !list) return;

    if (title) {
        title.innerHTML = `
            ${buildMatchGamePlanHeadingAvatarHtml(player, '')}
            <span class="match-game-plan-heading-copy">
                <span class="match-game-plan-heading-title">${escapeMatchHtml(player.navn)}</span>
                <span class="match-game-plan-heading-subtitle">Spillerinnsikt</span>
            </span>
        `;
    }
    if (label) label.innerText = '';
    removeMatchGamePlanClearPlayerButton(modal);
    modal.classList.add('is-player-insight');

    list.innerHTML = buildMatchGamePlanPlayerInsightHtml(player, match);
    showMatchGamePlanPlayerSelectModal(modal);
};

window.syncMatchGamePlanScroller = function() {
    const contentScroller = document.getElementById('match-game-plan-content-scroll');
    const tabsScroller = document.getElementById('match-game-plan-tabs');
    const wrap = tabsScroller?.closest('.match-game-plan-tabs-wrap');
    if (!contentScroller || !tabsScroller || !wrap) return;

    const isDesktop = window.innerWidth >= 768;
    const storedActiveTabId = contentScroller.dataset.activeGamePlanTab || matchGamePlanTabs[0].id;
    const pageWidth = contentScroller.clientWidth || 1;
    const activeIndex = isDesktop
        ? Math.max(0, matchGamePlanTabs.findIndex(tab => tab.id === storedActiveTabId))
        : Math.max(0, Math.min(
            matchGamePlanTabs.length - 1,
            Math.round(contentScroller.scrollLeft / pageWidth)
        ));
    const activeTab = matchGamePlanTabs[activeIndex];
    const maxScroll = contentScroller.scrollWidth - contentScroller.clientWidth;

    wrap.classList.toggle('can-scroll-left', activeIndex > 0 || (!isDesktop && contentScroller.scrollLeft > 6));
    wrap.classList.toggle('can-scroll-right', activeIndex < matchGamePlanTabs.length - 1 || (!isDesktop && maxScroll > 6 && contentScroller.scrollLeft < maxScroll - 6));

    const previousActiveTabId = tabsScroller.dataset.activeGamePlanTab || '';
    tabsScroller.querySelectorAll('.match-game-plan-tab[data-game-plan-tab]').forEach(btn => {
        const isActive = btn.dataset.gamePlanTab === activeTab.id;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
    });
    contentScroller.querySelectorAll('.match-game-plan-page').forEach(page => {
        page.classList.toggle('is-active', page.dataset.gamePlanPage === activeTab.id);
    });
    tabsScroller.dataset.activeGamePlanTab = activeTab.id;
    contentScroller.dataset.activeGamePlanTab = activeTab.id;
    window.activeMatchGamePlanTab = activeTab.id;

    const activeButton = tabsScroller.querySelector('.match-game-plan-tab[data-game-plan-tab].is-active');
    if (activeButton && previousActiveTabId !== activeTab.id) {
        const target = activeButton.offsetLeft - (tabsScroller.clientWidth / 2) + (activeButton.offsetWidth / 2);
        tabsScroller.scrollTo({ left: Math.max(0, target), behavior: isDesktop ? 'auto' : 'smooth' });
    }
};

window.goToMatchGamePlanTab = function(tabId, behavior = 'smooth') {
    const contentScroller = document.getElementById('match-game-plan-content-scroll');
    const tabIndex = matchGamePlanTabs.findIndex(tab => tab.id === tabId);
    if (!contentScroller || tabIndex === -1) return;

    contentScroller.dataset.activeGamePlanTab = tabId;
    window.activeMatchGamePlanTab = tabId;

    // Always rebuild set-piece tabs from the latest match so OffC/DefC/Roller stay isolated.
    if (matchGamePlanAssignmentKeys[tabId] && typeof window.refreshMatchGamePlanSetPieceTab === 'function') {
        window.refreshMatchGamePlanSetPieceTab(tabId);
    }

    if (window.innerWidth >= 768) {
        window.syncMatchGamePlanScroller();
        return;
    }

    contentScroller.scrollTo({ left: tabIndex * contentScroller.clientWidth, behavior });
    setTimeout(window.syncMatchGamePlanScroller, behavior === 'auto' ? 0 : 280);
};

window.navigateMatchGamePlan = function(direction) {
    const contentScroller = document.getElementById('match-game-plan-content-scroll');
    if (!contentScroller) return;

    const currentIndex = window.innerWidth >= 768
        ? Math.max(0, matchGamePlanTabs.findIndex(tab => tab.id === (contentScroller.dataset.activeGamePlanTab || matchGamePlanTabs[0].id)))
        : Math.round(contentScroller.scrollLeft / (contentScroller.clientWidth || 1));
    const nextIndex = Math.max(0, Math.min(matchGamePlanTabs.length - 1, currentIndex + direction));
    window.goToMatchGamePlanTab(matchGamePlanTabs[nextIndex].id);
};

window.initMatchGamePlanScroller = function() {
    const contentScroller = document.getElementById('match-game-plan-content-scroll');
    if (!contentScroller) return;

    ensureMatchGamePlanPitchPages(contentScroller);
    if (contentScroller.dataset.scrollBound === 'true') return;

    contentScroller.dataset.scrollBound = 'true';
    contentScroller.addEventListener('scroll', () => {
        if (contentScroller.dataset.scrollFrame === 'true') return;
        contentScroller.dataset.scrollFrame = 'true';
        requestAnimationFrame(() => {
            contentScroller.dataset.scrollFrame = 'false';
            window.syncMatchGamePlanScroller();
        });
    }, { passive: true });

    contentScroller.querySelectorAll('.match-game-plan-pitch-wrap').forEach(pitchWrap => {
        if (pitchWrap.dataset.pitchSwipeBound === 'true') return;

        let pitchStartX = 0;
        let pitchStartY = 0;
        pitchWrap.dataset.pitchSwipeBound = 'true';

        pitchWrap.addEventListener('touchstart', event => {
            if (event.touches.length !== 1) return;
            pitchStartX = event.touches[0].clientX;
            pitchStartY = event.touches[0].clientY;
        }, { passive: true });

        pitchWrap.addEventListener('touchend', event => {
            const touch = event.changedTouches && event.changedTouches[0];
            if (!touch) return;

            const deltaX = touch.clientX - pitchStartX;
            const deltaY = touch.clientY - pitchStartY;
            const hasHorizontalIntent = Math.abs(deltaX) > 44 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25;
            if (!hasHorizontalIntent) return;

            window.navigateMatchGamePlan(deltaX < 0 ? 1 : -1);
        }, { passive: true });
    });

    const initialTabId = window.activeMatchGamePlanTab && matchGamePlanTabs.some(tab => tab.id === window.activeMatchGamePlanTab)
        ? window.activeMatchGamePlanTab
        : matchGamePlanTabs[0].id;
    window.goToMatchGamePlanTab(initialTabId, 'auto');
};

function getMatchDetailsPanelId(panel) {
    if (!panel) return '';
    if (panel.dataset.matchPanel) return panel.dataset.matchPanel;
    if (panel.classList.contains('match-game-plan-panel')) return 'kampplan';
    if (panel.classList.contains('match-coach-notes-panel')) return 'trenernotater';
    if (panel.classList.contains('match-subs-panel')) return 'bytter';
    if (panel.classList.contains('match-stats-panel')) return 'spillerbors';
    if (panel.classList.contains('match-opponent-info-panel')) return 'motstanderinfo';
    if (panel.classList.contains('match-summary-panel')) return 'kampoppsummering';
    if (panel.classList.contains('match-bench-panel')) return 'kamptropp';
    return '';
}

function setMatchDetailsPanelCollapsed(panel, collapsed) {
    if (!panel) return;
    panel.classList.toggle('is-collapsed', collapsed);
    const control = panel.querySelector('.match-panel-toggle-btn')
        || panel.querySelector('.match-bench-topline[aria-expanded]');
    if (!control) return;
    control.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    control.setAttribute(
        'aria-label',
        collapsed
            ? (control.dataset.showLabel || 'Vis seksjon')
            : (control.dataset.hideLabel || 'Skjul seksjon')
    );
}

function isMatchDetailsPairPanelId(panelId) {
    return panelId === 'kamptropp' || panelId === 'oppstilling';
}

function syncMatchDetailPairPanelsAfterExclusiveClose() {
    window.matchDetailPairPanelState = window.matchDetailPairPanelState || { kamptropp: false, oppstilling: false };
    const pairState = window.matchDetailPairPanelState;
    document.querySelectorAll('#kampdetaljer-info [data-match-panel="kamptropp"], #kampdetaljer-info [data-match-panel="oppstilling"]').forEach(panel => {
        const panelId = getMatchDetailsPanelId(panel);
        setMatchDetailsPanelCollapsed(panel, pairState[panelId] !== true);
    });
    if (pairState.kamptropp === true) return 'kamptropp';
    if (pairState.oppstilling === true) return 'oppstilling';
    return '';
}

window.onMatchPanelToplineClick = function(event) {
    const topline = event.currentTarget;
    if (!topline) return;

    const interactive = event.target.closest('a, button, input, select, textarea, label');
    if (interactive && !interactive.classList.contains('match-panel-toggle-btn')) {
        return;
    }

    const panel = topline.closest('.match-collapsible-panel');
    if (!panel) return;

    if (interactive?.classList.contains('match-panel-toggle-btn')) {
        event.preventDefault();
    }
    window.toggleMatchPanel(panel);
};

/** Mobile viewport check for accordion scroll-into-view. */
function isMatchDetailsMobileViewport() {
    return typeof window.matchMedia === 'function'
        && window.matchMedia('(max-width: 767px)').matches;
}

/** Pin Kamptropp to viewport top — same scrollIntoView path as the other accordion cards. */
function scrollMatchDetailsPanelToViewportTop(panel) {
    if (!panel || !isMatchDetailsMobileViewport()) return;
    if (typeof panel.scrollIntoView !== 'function') return;

    // Double rAF: wait for accordion expand / sibling collapse to settle layout.
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            if (!panel.isConnected || panel.classList.contains('is-collapsed')) return;
            panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
}

window.toggleMatchPanel = function(btnOrPanel) {
    const panel = btnOrPanel?.classList?.contains('match-collapsible-panel')
        ? btnOrPanel
        : btnOrPanel?.closest('.match-collapsible-panel');
    if (!panel) return;

    const panelId = getMatchDetailsPanelId(panel);
    const isPairPanel = isMatchDetailsPairPanelId(panelId);
    const shouldOpen = panel.classList.contains('is-collapsed');
    window.matchDetailPairPanelState = window.matchDetailPairPanelState || { kamptropp: false, oppstilling: false };

    if (shouldOpen) {
        document.querySelectorAll('#kampdetaljer-info .match-collapsible-panel').forEach(otherPanel => {
            if (otherPanel === panel) return;
            const otherId = getMatchDetailsPanelId(otherPanel);
            if (isPairPanel && isMatchDetailsPairPanelId(otherId)) return;
            setMatchDetailsPanelCollapsed(otherPanel, true);
        });

        setMatchDetailsPanelCollapsed(panel, false);
        window.activeMatchDetailsOpenPanel = panelId;
        if (isPairPanel) window.matchDetailPairPanelState[panelId] = true;
        /* Mobile = same in-page accordion as desktop. */
        if (typeof window.syncMatchDetailHeroNavActive === 'function') {
            window.syncMatchDetailHeroNavActive(panelId);
        }
        if (panelId === 'kamptropp') {
            scrollMatchDetailsPanelToViewportTop(panel);
        } else if (isMatchDetailsMobileViewport() && typeof panel.scrollIntoView === 'function') {
            requestAnimationFrame(() => {
                panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        }
    } else {
        setMatchDetailsPanelCollapsed(panel, true);
        if (isPairPanel) {
            window.matchDetailPairPanelState[panelId] = false;
            const siblingId = panelId === 'kamptropp' ? 'oppstilling' : 'kamptropp';
            window.activeMatchDetailsOpenPanel = window.matchDetailPairPanelState[siblingId] === true
                ? siblingId
                : '';
        } else {
            window.activeMatchDetailsOpenPanel = syncMatchDetailPairPanelsAfterExclusiveClose();
        }
        if (typeof window.syncMatchDetailHeroNavActive === 'function') {
            window.syncMatchDetailHeroNavActive(window.activeMatchDetailsOpenPanel || '');
        }
    }

    if (shouldOpen && panelId === 'kampplan') {
        requestAnimationFrame(() => {
            window.initMatchGamePlanScroller();
            window.syncMatchGamePlanScroller();
        });
    }

    if (shouldOpen && panelId === 'trenernotater') {
        requestAnimationFrame(() => window.autosizeMatchCoachNotesFields(panel));
    }

    if (shouldOpen && panelId === 'kampoppsummering') {
        if (typeof window.ensureMatchSummaryPanelContent === 'function') {
            window.ensureMatchSummaryPanelContent(panel);
        }
    }

    if (shouldOpen && panelId === 'spillerbors') {
        const match = (window.activeMatches || []).find(item => item.id === window.activeDetailsId);
        const list = document.getElementById('kampdetaljer-spillerbors');
        if (match && list && !list.children.length && typeof window.renderPlayerRowForm === 'function') {
            window.renderPlayerRowForm(match);
        }
    }

    if (shouldOpen && isPairPanel) {
        requestAnimationFrame(() => {
            const match = (window.activeMatches || []).find(item => item.id === window.activeDetailsId);
            if (!match) return;
            removeMatchGamePlanSamspillPanelsDom();
            // Pitch/samspill chips live on Lagoppstilling — skip heavy work for Kamptropp-only open.
            const needPitchSync = panelId === 'oppstilling'
                || window.matchDetailPairPanelState?.oppstilling === true;
            if (needPitchSync) {
                syncMatchGamePlanLineupOverlayUi(match);
                renderMatchGamePlanSamspillSummary(match);
                syncMatchGamePlanPitchSamspillZoneTotals(match);
                if (typeof window.drawMatchGamePlanChemistryLines === 'function') {
                    window.drawMatchGamePlanChemistryLines(match);
                }
            }
            syncMatchDetailSquadCardSizeToPitch();
        });
    }
};

window.toggleMatchBenchPanel = window.toggleMatchPanel;

window.syncMatchDetailHeroNavActive = function(activeId = '') {
    const root = document.querySelector('#kampdetaljer-info .match-detail-card')
        || document.getElementById('kampdetaljer-info');
    if (!root) return;
    const id = String(activeId || window.activeMatchDetailsOpenPanel || '').trim();
    root.querySelectorAll('[data-summary-card]').forEach(btn => {
        const isActive = Boolean(id) && btn.dataset.summaryCard === id;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-current', isActive ? 'true' : 'false');
    });
};

window.openMatchDetailsPanelFromSummary = function(cardId, matchId) {
    const id = String(cardId || '').trim();
    if (!id) return;

    if (id === 'hero') {
        const hero = document.querySelector('#kampdetaljer-info .match-detail-card');
        if (hero && typeof hero.scrollIntoView === 'function') {
            hero.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        window.syncMatchDetailHeroNavActive('');
        return;
    }

    if (id === 'kampstats') {
        if (!matchId) return;
        window.pendingKampstatMatchId = matchId;
        window.statsLagSection = 'kampdata';
        if (typeof window.switchTab === 'function') window.switchTab('statistikk');
        if (typeof window.setStatsLagSection === 'function') window.setStatsLagSection('kampdata');
        if (typeof window.openKampstatsForMatch === 'function') {
            window.openKampstatsForMatch(matchId);
        }
        return;
    }

    const panel = document.querySelector(`#kampdetaljer-info [data-match-panel="${id}"]`);
    if (!panel) return;
    if (panel.classList.contains('is-collapsed')) {
        window.toggleMatchPanel(panel);
    } else {
        window.syncMatchDetailHeroNavActive(id);
        if (id === 'kamptropp') {
            scrollMatchDetailsPanelToViewportTop(panel);
        } else if (typeof panel.scrollIntoView === 'function') {
            requestAnimationFrame(() => {
                panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        }
    }
};

window.updateMatchRatingHint = function(select) {
    if (!select) return;

    const row = select.closest('.match-stats-player-row');
    const rating = Number(select.value) || 0;
    syncMatchPlayerStatHint(row);

    const tooltipRows = row ? row.querySelectorAll('.match-rating-tooltip-row') : [];
    tooltipRows.forEach(tooltipRow => {
        tooltipRow.classList.toggle(
            'is-selected',
            Number(tooltipRow.querySelector('.match-rating-tooltip-score')?.textContent) === rating
        );
    });
};

window.selectMatchRatingFromGuide = function(button, rating) {
    const row = button?.closest('.match-stats-player-row');
    const select = row ? row.querySelector('.player-rating-select') : null;
    if (!select) return;

    select.value = String(rating);
    window.updateMatchRatingHint(select);
};

window.closeMatchInfo = function() {
    switchTab('kamper');
};

window.goToMatchTactics = function(matchId) {
    if (!matchId) return;

    window.activeDetailsId = matchId;
    window.switchTab('taktikk');
    setTimeout(() => {
        const tacticalSelect = document.getElementById('tacticalMatchSelect');
        if (!tacticalSelect) return;
        tacticalSelect.value = matchId;
        if (typeof window.loadMatchTactics === 'function') {
            window.loadMatchTactics();
        }
    }, 50);
};

window.toggleMotm = function(btn) {
    const isActive = btn.getAttribute('data-active') === 'true';

    document.querySelectorAll('.player-motm-btn').forEach(b => {
        b.setAttribute('data-active', 'false');
        b.classList.remove('is-active');
    });

    if (!isActive) {
        btn.setAttribute('data-active', 'true');
        btn.classList.add('is-active');
    }
};

window.resolveMatchLiveDurationMinutes = function(match) {
    const stored = Math.max(0, Math.floor(Number(match?.liveDurationMinutes) || 0));
    if (stored > 0) return stored;

    const subs = Array.isArray(match?.liveSubstitutions) ? match.liveSubstitutions : [];
    return subs.reduce((max, sub) => {
        const minute = Math.floor(Number(String(sub?.minute ?? '').trim().replace(/'$/, '')) || 0);
        return Number.isFinite(minute) ? Math.max(max, minute) : max;
    }, 0);
};

/** Kampvarighet for spilletidsberegning — minst 90, ellers klippes innbyttere for tidlig. */
window.getMatchPlayingTimeDuration = function(match) {
    return Math.max(
        90,
        resolveMatchLiveDurationForPositions(match),
        typeof window.resolveMatchLiveDurationMinutes === 'function'
            ? window.resolveMatchLiveDurationMinutes(match)
            : 0,
        Math.floor(Number(match?.liveDurationMinutes) || 0)
    );
};

window.getMatchLiveMinutesPlayedMap = function(match) {
    if (!match || typeof window.computeLiveMinutesPlayed !== 'function') return {};
    const duration = window.getMatchPlayingTimeDuration(match);
    const subs = Array.isArray(match.liveSubstitutions) ? match.liveSubstitutions : [];
    return window.computeLiveMinutesPlayed(match, subs, duration) || {};
};

/** Sum av faktiske posisjonsstints fra bytteloggen (f.eks. 45+15 → 60). */
function sumMatchLivePositionMinutes(match, playerObj) {
    if (!match || !playerObj) return 0;

    const stints = getMatchLiveComputedPositionStints(match, playerObj);
    if (Array.isArray(stints) && stints.length) {
        return stints.reduce(
            (sum, stint) => sum + Math.max(0, Math.floor(Number(stint?.minutes) || 0)),
            0
        );
    }

    const posMap = getMatchLiveComputedPositionMinutesMap(match, playerObj);
    return Object.values(posMap || {}).reduce(
        (sum, mins) => sum + Math.max(0, Math.floor(Number(mins) || 0)),
        0
    );
}

function getMatchLiveOnOffMinutes(match, playerObj) {
    if (!match || !playerObj) return 0;
    const liveMap = window.getMatchLiveMinutesPlayedMap(match);
    const liveRaw = window.getPlayerRefMapValue(liveMap, playerObj, null);
    if (liveRaw === null || liveRaw === undefined || liveRaw === '') return 0;
    return Math.max(0, Math.floor(Number(liveRaw) || 0));
}

/**
 * Live/Bytter-spilletid for én spiller.
 * Innbyttere: on/off (f.eks. inn 60' → 30').
 * Startellever: posisjonsstints (f.eks. 45+15 → 60).
 */
function getMatchLivePlayerMinutes(match, playerObj) {
    if (!match || !playerObj) return null;

    const onOff = getMatchLiveOnOffMinutes(match, playerObj);
    const fromPositions = sumMatchLivePositionMinutes(match, playerObj);
    const started = typeof window.isPlayerInMatchStartingXi === 'function'
        && window.isPlayerInMatchStartingXi(match, playerObj);

    if (!started) {
        // Unngå for korte posisjonsstints (f.eks. 5') når innbytte til full tid er 30'.
        const best = Math.max(onOff, fromPositions);
        return best > 0 ? best : null;
    }

    if (fromPositions > 0) return fromPositions;
    return onOff > 0 ? onOff : null;
}

/** Spilletid i Bytter-panelet: samme fasit som Spillerbørs-Min. */
function getMatchSubsPanelPlayerMinutes(match, playerObj) {
    if (!match || !playerObj) return null;
    if (typeof window.getMatchPlayerMinutesForSpillerbors === 'function') {
        return window.getMatchPlayerMinutesForSpillerbors(match, playerObj);
    }
    return getMatchLivePlayerMinutes(match, playerObj);
}

/**
 * Spilletid i Spillerbørs (Min) og Spilletid-fanen:
 * Bytteloggens faktiske minutter (posisjonsstints) er fasit når de finnes.
 */
window.getMatchPlayerMinutesForSpillerbors = function(match, playerObj) {
    if (!match || !playerObj) return null;

    const liveActual = getMatchLivePlayerMinutes(match, playerObj);
    if (liveActual > 0) return liveActual;

    const storedRaw = window.getPlayerRefMapValue(match.minutesPlayed, playerObj, null);
    if (storedRaw !== null && storedRaw !== undefined && storedRaw !== '') {
        const stored = Math.max(0, Math.floor(Number(storedRaw) || 0));
        return stored > 0 ? stored : null;
    }

    return null;
};

/** Which Spillerbørs accordion row is open (player id/name). Toggle never re-renders rows. */
let matchStatsAccordionOpenKey = '';
let matchStatsAccordionMatchId = '';
/** Squad filter for Spillerbørs list: ALL | START | BENCH */
let matchStatsSquadFilter = 'ALL';

function getMatchStatsRowStartGroup(match, playerObj) {
    const status = typeof window.getPlayerMatchStartStatus === 'function'
        ? window.getPlayerMatchStartStatus(match, playerObj)
        : '';
    if (status === 'S') return 'S';
    if (status === 'B') return 'B';
    return 'U';
}

/**
 * Split Spillerbørs into two fixed column wrappers.
 * CSS shows them stacked on mobile and side-by-side on PC.
 * Once split, keep players in place — accordion open only grows a column downward.
 */
function layoutMatchStatsListColumns(list = document.getElementById('kampdetaljer-spillerbors'), options = {}) {
    if (!list) return;
    const force = options.force === true;

    const unwrapColumns = () => {
        list.querySelectorAll(':scope > .match-stats-list-col').forEach((col) => {
            while (col.firstChild) list.insertBefore(col.firstChild, col);
            col.remove();
        });
        list.classList.remove('is-two-col');
    };

    const hasTwo = list.classList.contains('is-two-col')
        && list.querySelectorAll(':scope > .match-stats-list-col').length === 2;

    // Keep existing column assignment stable (opening a card must not move players).
    if (hasTwo && !force) return;

    unwrapColumns();

    if (list.querySelector(':scope > .match-stats-empty')) return;

    let rows = Array.from(list.querySelectorAll(':scope > .match-stats-player-row'));
    if (!rows.length) {
        rows = Array.from(list.querySelectorAll('.match-stats-player-row'));
    }
    if (rows.length <= 1) return;

    const visible = rows.filter((row) => !row.classList.contains('is-filter-hidden'));
    const hidden = rows.filter((row) => row.classList.contains('is-filter-hidden'));
    const splitCount = visible.length || rows.length;
    if (splitCount <= 1) {
        // One visible player: keep single flow, no wrappers.
        return;
    }
    const mid = Math.ceil(splitCount / 2);
    const colA = document.createElement('div');
    const colB = document.createElement('div');
    colA.className = 'match-stats-list-col';
    colB.className = 'match-stats-list-col';
    visible.forEach((row, index) => {
        (index < mid ? colA : colB).appendChild(row);
    });
    hidden.forEach((row) => colA.appendChild(row));
    list.appendChild(colA);
    list.appendChild(colB);
    list.classList.add('is-two-col');
}

function getMatchStatsSquadFilterSnittBors(list, filter = matchStatsSquadFilter) {
    if (!list) return null;
    const activeFilter = ['ALL', 'START', 'BENCH'].includes(filter) ? filter : 'ALL';
    const ratings = [];

    list.querySelectorAll('.match-stats-player-row.is-accordion').forEach((row) => {
        const group = String(row.dataset.startGroup || 'U');
        const inFilter = activeFilter === 'ALL'
            || (activeFilter === 'START' && group === 'S')
            || (activeFilter === 'BENCH' && group === 'B');
        if (!inFilter) return;
        if (row.classList.contains('is-bench-only')) return;

        const rating = Math.max(0, Math.floor(Number(row.querySelector('.player-rating-select')?.value) || 0));
        if (rating > 0) ratings.push(rating);
    });

    if (!ratings.length) return null;
    return Math.round((ratings.reduce((sum, value) => sum + value, 0) / ratings.length) * 10) / 10;
}

function updateMatchStatsSquadSnittHeading(list = document.getElementById('kampdetaljer-spillerbors')) {
    const panel = document.querySelector('#kampdetaljer-info .match-stats-panel');
    const snittEl = panel?.querySelector('[data-stats-squad-snitt]');
    if (!snittEl) return;

    const snitt = getMatchStatsSquadFilterSnittBors(list, matchStatsSquadFilter);
    if (snitt == null) {
        snittEl.hidden = true;
        snittEl.textContent = '';
        snittEl.removeAttribute('title');
        snittEl.removeAttribute('aria-label');
        return;
    }

    const label = snitt.toFixed(1);
    snittEl.hidden = false;
    snittEl.innerHTML = `<i class="fa-solid fa-star" aria-hidden="true"></i><span>${escapeMatchHtml(label)}</span>`;
    snittEl.title = `Snittbørs ${label}`;
    snittEl.setAttribute('aria-label', `Snittbørs ${label}`);
}

function applyMatchStatsSquadFilter(list = document.getElementById('kampdetaljer-spillerbors')) {
    const panel = document.querySelector('#kampdetaljer-info .match-stats-panel');
    const toolbar = panel?.querySelector('[data-stats-squad-toolbar]') || null;
    if (!list) return;

    const filter = ['ALL', 'START', 'BENCH'].includes(matchStatsSquadFilter)
        ? matchStatsSquadFilter
        : 'ALL';
    matchStatsSquadFilter = filter;

    let countAll = 0;
    let countStart = 0;
    let countBench = 0;
    let openHidden = false;

    list.querySelectorAll('.match-stats-player-row.is-accordion').forEach((row) => {
        const group = String(row.dataset.startGroup || 'U');
        countAll += 1;
        if (group === 'S') countStart += 1;
        if (group === 'B') countBench += 1;

        const show = filter === 'ALL'
            || (filter === 'START' && group === 'S')
            || (filter === 'BENCH' && group === 'B');
        row.classList.toggle('is-filter-hidden', !show);
        if (!show && row.classList.contains('is-open')) openHidden = true;
    });

    if (openHidden) setMatchStatsAccordionOpen('', false);
    layoutMatchStatsListColumns(list, { force: true });

    if (toolbar) {
        toolbar.querySelectorAll('[data-match-stat-action="squad-filter"]').forEach((btn) => {
            const active = btn.dataset.filter === filter;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        const headingLabel = filter === 'START'
            ? 'Startere'
            : (filter === 'BENCH' ? 'Benk' : 'Alle');
        const headingCount = filter === 'START'
            ? countStart
            : (filter === 'BENCH' ? countBench : countAll);
        const headingEl = toolbar.querySelector('[data-stats-squad-heading]');
        if (headingEl) {
            headingEl.innerHTML = `<span data-stats-squad-label>${escapeMatchHtml(headingLabel)}</span><span data-filter-count-active>${headingCount}</span>`;
        }
        updateMatchStatsSquadSnittHeading(list);
    }
}

function scrollMatchStatsSquadListToTop() {
    const list = document.getElementById('kampdetaljer-spillerbors');
    if (!list) return;
    const reset = () => {
        list.scrollTop = 0;
        if (typeof list.scrollTo === 'function') list.scrollTo(0, 0);
    };
    reset();
    requestAnimationFrame(() => {
        reset();
        requestAnimationFrame(reset);
    });
}

function setMatchStatsSquadFilter(filter) {
    matchStatsSquadFilter = String(filter || 'ALL').toUpperCase();
    applyMatchStatsSquadFilter();
    scrollMatchStatsSquadListToTop();
}

function getMatchStatsAccordionPlayerKey(playerObj) {
    return String(playerObj?.id || playerObj?.navn || '').trim();
}

function setMatchStatsAccordionOpen(playerKey, open) {
    const list = document.getElementById('kampdetaljer-spillerbors');
    if (!list) return;
    const targetKey = open ? String(playerKey || '').trim() : '';
    list.querySelectorAll('.match-stats-player-row.is-accordion').forEach((row) => {
        const key = String(row.dataset.playerKey || '').trim();
        const shouldOpen = Boolean(targetKey) && key === targetKey;
        row.classList.toggle('is-open', shouldOpen);
        const toggle = row.querySelector('[data-stats-accordion-toggle]');
        if (toggle) toggle.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    });
    matchStatsAccordionOpenKey = targetKey;
}

function toggleMatchStatsAccordion(playerKey) {
    const key = String(playerKey || '').trim();
    if (!key) return;
    const nextOpen = matchStatsAccordionOpenKey === key ? '' : key;
    setMatchStatsAccordionOpen(nextOpen, Boolean(nextOpen));
    // Desktop 2-kolonne: ikke scrollIntoView — det flytter hele lista (begge kolonner) i viewport.
    if (nextOpen && !(typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 900px)').matches)) {
        const rows = document.querySelectorAll('#kampdetaljer-spillerbors .match-stats-player-row.is-accordion');
        const row = Array.from(rows).find((el) => el.dataset.playerKey === nextOpen);
        if (row) {
            requestAnimationFrame(() => {
                row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
        }
    }
}

function syncMatchStatsPlayerSummary(row) {
    if (!row) return;
    const summary = row.querySelector('[data-stats-player-summary]');
    if (!summary) return;

    const minInput = row.querySelector('.player-minutes-input');
    const goalsInput = row.querySelector('.player-goals-input');
    const assistsInput = row.querySelector('.player-assists-input');
    const ratingSelect = row.querySelector('.player-rating-select');
    const yellowBtn = row.querySelector('.player-card-btn.is-yellow');
    const redBtn = row.querySelector('.player-card-btn.is-red');
    const motmBtn = row.querySelector('.player-motm-btn');
    const benchBtn = row.querySelector('.player-bench-btn');

    const minRaw = String(minInput?.value || '').trim();
    const minEl = summary.querySelector('[data-summary-min]');
    if (minEl) minEl.textContent = minRaw === '' ? '—' : `${minRaw}'`;

    const goals = Math.max(0, Math.floor(Number(goalsInput?.value) || 0));
    const assists = Math.max(0, Math.floor(Number(assistsInput?.value) || 0));
    const rating = Math.max(0, Math.floor(Number(ratingSelect?.value) || 0));
    const hasYellow = yellowBtn?.getAttribute('data-active') === 'true';
    const hasRed = redBtn?.getAttribute('data-active') === 'true';
    const isMotm = motmBtn?.getAttribute('data-active') === 'true';
    const isBench = benchBtn?.getAttribute('data-active') === 'true';

    const tagsEl = summary.querySelector('[data-summary-tags]');
    if (tagsEl) {
        const bits = [];
        if (goals > 0) bits.push(`<span class="match-stats-summary-chip is-goal">⚽ ${goals}</span>`);
        if (assists > 0) bits.push(`<span class="match-stats-summary-chip is-assist">A ${assists}</span>`);
        if (hasYellow) bits.push('<span class="match-stats-summary-chip is-yellow" aria-label="Gult kort"></span>');
        if (hasRed) bits.push('<span class="match-stats-summary-chip is-red" aria-label="Rødt kort"></span>');
        if (isMotm) bits.push('<span class="match-stats-summary-chip is-bb" aria-label="Banens beste"><i class="fa-solid fa-crown" aria-hidden="true"></i></span>');
        if (isBench) bits.push('<span class="match-stats-summary-chip is-bench">BENK</span>');
        tagsEl.innerHTML = bits.join('');
    }

    const borsEl = summary.querySelector('[data-summary-bors-value]');
    if (borsEl) borsEl.textContent = rating > 0 ? String(rating) : '–';

    updateMatchStatsSquadSnittHeading();
}

function buildMatchStatsPlayerSummaryHtml(playerObj, match, state = {}) {
    const name = String(playerObj?.navn || '').trim() || 'Spiller';
    const photoUrl = getMatchGamePlanPlayerPhotoUrl(playerObj);
    const formationId = typeof getMatchGamePlanFormation === 'function'
        ? getMatchGamePlanFormation(match)
        : String(match?.formation || match?.lineupFormation || '').trim();
    const posId = typeof getPlayerMatchPlayedPositionIds === 'function'
        ? ((getPlayerMatchPlayedPositionIds(match, playerObj) || [])[0] || '')
        : (typeof getMatchPlayerSpillerborsPosId === 'function'
            ? (getMatchPlayerSpillerborsPosId(match, playerObj) || '')
            : '');
    const posCode = posId && typeof getMatchGamePlanPositionBadgeLabel === 'function'
        ? getMatchGamePlanPositionBadgeLabel(posId, formationId)
        : posId;
    const minutes = state.minutes;
    const minutesText = minutes == null || minutes === '' ? '—' : `${minutes}'`;
    const rating = Number(state.rating) || 0;
    const goals = Number(state.goals) || 0;
    const assists = Number(state.assists) || 0;
    const tagBits = [];
    if (goals > 0) tagBits.push(`<span class="match-stats-summary-chip is-goal">⚽ ${goals}</span>`);
    if (assists > 0) tagBits.push(`<span class="match-stats-summary-chip is-assist">A ${assists}</span>`);
    if (state.hasYellow) tagBits.push('<span class="match-stats-summary-chip is-yellow" aria-label="Gult kort"></span>');
    if (state.hasRed) tagBits.push('<span class="match-stats-summary-chip is-red" aria-label="Rødt kort"></span>');
    if (state.isMotm) tagBits.push('<span class="match-stats-summary-chip is-bb" aria-label="Banens beste"><i class="fa-solid fa-crown" aria-hidden="true"></i></span>');
    if (state.isBenchOnly) tagBits.push('<span class="match-stats-summary-chip is-bench">BENK</span>');

    return `
        <button
            type="button"
            class="match-stats-player-summary"
            data-stats-player-summary
            data-stats-accordion-toggle
            aria-expanded="false"
            aria-label="Vis eller skjul Spillerbørs for ${escapeMatchHtml(name)}"
        >
            <span class="match-stats-summary-thumb" aria-hidden="true">
                ${photoUrl
                    ? `<img src="${escapeMatchHtml(photoUrl)}" alt="" loading="lazy" decoding="async">`
                    : '<i class="fa-solid fa-user"></i>'}
            </span>
            <span class="match-stats-summary-copy">
                <span class="match-stats-summary-name">${escapeMatchHtml(name)}</span>
                <span class="match-stats-summary-meta">
                    ${posCode
                        ? `<span class="match-stats-summary-chip is-pos">${escapeMatchHtml(posCode)}</span>`
                        : ''}
                    <span class="match-stats-summary-min" data-summary-min>${escapeMatchHtml(minutesText)}</span>
                    <span class="match-stats-summary-tags" data-summary-tags>${tagBits.join('')}</span>
                </span>
            </span>
            <span class="match-stats-summary-bors" data-stats-summary-bors title="Sett børs">
                <span class="match-stats-summary-bors-label">Børs</span>
                <span class="match-stats-summary-bors-value" data-summary-bors-value>${rating > 0 ? escapeMatchHtml(String(rating)) : '–'}</span>
            </span>
            <span class="match-stats-summary-chevron" aria-hidden="true">
                <i class="fa-solid fa-chevron-down"></i>
            </span>
        </button>
    `;
}

window.renderPlayerRowForm = function(match) {
    const formList = document.getElementById('kampdetaljer-spillerbors');
    if (!formList) return;

    const matchId = String(match?.id || '');
    if (matchId !== matchStatsAccordionMatchId) {
        matchStatsAccordionMatchId = matchId;
        matchStatsAccordionOpenKey = '';
        matchStatsSquadFilter = 'ALL';
    }

    formList.innerHTML = '';

    const participantRefs = typeof window.getMatchParticipantRefs === 'function'
        ? window.getMatchParticipantRefs(match)
        : window.getAttendingPlayerRefs(match.attendance);
    const hasStoredAttendance = window.getAttendingPlayerRefs(match.attendance).length > 0;

    if (participantRefs.length === 0) {
        const emptyMessage = typeof window.getMatchSquadEmptyMessage === 'function'
            ? window.getMatchSquadEmptyMessage(match)
            : 'Ingen spillere i kamptroppen. Trykk oppmøte for å registrere.';
        formList.innerHTML = `
            <div class="match-stats-empty">
                <i class="fa-solid fa-clipboard-user"></i>
                <span>${escapeMatchHtml(emptyMessage)}</span>
            </div>`;
        return;
    }

    const sortedPlayers = [...(window.activePlayers || [])]
        .filter(p => participantRefs.some(ref => window.playerRefMatches(ref, p)))
        .sort((a, b) => a.navn.localeCompare(b.navn));

    const fallbackPlayers = participantRefs
        .filter(ref => !sortedPlayers.some(p => window.playerRefMatches(ref, p)))
        .map(ref => window.findPlayerByRef(ref) || { id: ref, navn: window.getPlayerNameFromRef(ref) });

    const playersToRender = [...sortedPlayers, ...fallbackPlayers].sort((a, b) =>
        a.navn.localeCompare(b.navn)
    );

    if (!hasStoredAttendance) {
        const notice = document.createElement('div');
        notice.className = 'match-stats-notice';
        notice.innerHTML = 'Oppmøteliste mangler for denne kampen, men lagret kampstatistikk vises her. Trykk <b>Legg til</b> for å bekrefte troppen.';
        formList.appendChild(notice);
    }

    playersToRender.forEach(playerObj => {
        const player = playerObj.navn;
        const playerId = playerObj.id;
        const playerAttr = escapeMatchHtml(player);
        const playerIdAttr = escapeMatchHtml(playerId || '');
        const prevGoals = window.getPlayerRefMapValue(match.scorers, playerObj, 0);
        const prevAssists = window.getPlayerRefMapValue(match.assists, playerObj, 0);
        const prevRating = window.getPlayerRefMapValue(match.ratings, playerObj, 0);
        const minutesPlayed = typeof window.getMatchPlayerMinutesForSpillerbors === 'function'
            ? window.getMatchPlayerMinutesForSpillerbors(match, playerObj)
            : (() => {
                const minutesPlayedRaw = window.getPlayerRefMapValue(match.minutesPlayed, playerObj, null);
                return minutesPlayedRaw === null || minutesPlayedRaw === undefined || minutesPlayedRaw === ''
                    ? null
                    : Math.max(0, Math.floor(Number(minutesPlayedRaw) || 0)) || null;
            })();
        const hasYellow = window.playerRefListIncludes(match.guleKort, playerObj);
        const hasRed = window.playerRefListIncludes(match.rodeKort, playerObj);
        const isMotm = window.motmMatchesPlayer(match.motm, playerObj);
        const isBenchOnly = typeof window.isPlayerBenchOnly === 'function'
            ? window.isPlayerBenchOnly(match, playerObj)
            : false;
        const scoreOptions = [0,1,2,3,4,5,6,7,8,9,10];
        const playerKey = getMatchStatsAccordionPlayerKey(playerObj);
        const isAccordionOpen = Boolean(playerKey) && matchStatsAccordionOpenKey === playerKey;
        const startGroup = getMatchStatsRowStartGroup(match, playerObj);

        const div = document.createElement('div');
        div.className = `match-stats-player-row is-accordion${isBenchOnly ? ' is-bench-only' : ''}${isAccordionOpen ? ' is-open' : ''}`;
        div.dataset.playerKey = playerKey;
        div.dataset.startGroup = startGroup;
        div.innerHTML = `
            ${buildMatchStatsPlayerSummaryHtml(playerObj, match, {
                minutes: minutesPlayed,
                rating: prevRating,
                goals: prevGoals,
                assists: prevAssists,
                hasYellow,
                hasRed,
                isMotm,
                isBenchOnly
            })}
            ${buildMatchStatsPlayerAvatarHtml(playerObj)}
            ${buildMatchRatingCommentHtml(prevRating, isBenchOnly)}
            <div class="match-stats-player-body">
                <div class="match-stats-controls">
                    <div class="player-pitch-stats match-stats-pitch-controls${isBenchOnly ? ' is-disabled' : ''}">
                        <div class="match-stat-field">
                            ${buildMatchStatLabel('MIN')}
                            <div class="match-stat-chip blknapp">
                                <input
                                    type="number"
                                    inputmode="numeric"
                                    min="0"
                                    max="120"
                                    step="1"
                                    class="match-stat-chip-value player-minutes-input match-stat-minutes-input${minutesPlayed === null ? ' is-empty' : ''}"
                                    data-player-id="${playerIdAttr}"
                                    data-player="${playerAttr}"
                                    value="${minutesPlayed === null ? '' : minutesPlayed}"
                                    placeholder="—"
                                    aria-label="Spilletid i minutter for ${playerAttr}"
                                    title="Total spilletid. Forhåndsutfylt fra Live/Bytter — det du lagrer her er fasit."
                                >
                            </div>
                        </div>
                        <div class="match-stat-field">
                            ${buildMatchStatLabel('MÅL')}
                            <div class="match-stat-chip blknapp">
                                <select class="match-stat-chip-value player-goals-input match-stat-select" data-player-id="${playerIdAttr}" data-player="${playerAttr}" aria-label="Mål for ${playerAttr}">
                                    ${scoreOptions.map(v => `<option value="${v}" ${Number(prevGoals) === v ? 'selected' : ''}>${v}</option>`).join('')}
                                </select>
                            </div>
                        </div>
                        <div class="match-stat-field">
                            ${buildMatchStatLabel('ASS')}
                            <div class="match-stat-chip blknapp">
                                <select class="match-stat-chip-value player-assists-input match-stat-select" data-player-id="${playerIdAttr}" data-player="${playerAttr}" aria-label="Assist for ${playerAttr}">
                                    ${scoreOptions.map(v => `<option value="${v}" ${Number(prevAssists) === v ? 'selected' : ''}>${v}</option>`).join('')}
                                </select>
                            </div>
                        </div>
                        <div class="match-stat-field match-rating-field">
                            ${buildMatchStatLabel('BØRS')}
                            <div class="match-stat-chip blknapp">
                                <select
                                    class="match-stat-chip-value player-rating-select match-stat-select match-stat-select-rating"
                                    data-match-stat-action="rating-select"
                                    data-player-id="${playerIdAttr}"
                                    data-player="${playerAttr}"
                                    aria-label="Børs for ${playerAttr}"
                                >
                                    <option value="0" ${prevRating === 0 ? 'selected' : ''}>--</option>
                                    ${[1,2,3,4,5,6,7,8,9,10].map(v =>
                                        `<option value="${v}" ${prevRating === v ? 'selected' : ''}>${v}</option>`
                                    ).join('')}
                                </select>
                            </div>
                            ${buildMatchRatingTooltipHtml(prevRating)}
                        </div>
                        <div class="match-stats-card-group">
                            <div class="match-stat-field is-icon-only">
                                <button type="button" data-match-stat-action="yellow-card" class="blknapp player-card-btn is-yellow is-icon${hasYellow ? ' is-active' : ''}" data-player-id="${playerIdAttr}" data-player="${playerAttr}" data-type="yellow" data-active="${hasYellow ? 'true' : 'false'}" aria-label="Gult kort" title="Gult kort"><span class="blknapp-card-mark is-yellow" aria-hidden="true"></span></button>
                            </div>
                            <div class="match-stat-field is-icon-only">
                                <button type="button" data-match-stat-action="red-card" class="blknapp player-card-btn is-red is-icon${hasRed ? ' is-active' : ''}" data-player-id="${playerIdAttr}" data-player="${playerAttr}" data-type="red" data-active="${hasRed ? 'true' : 'false'}" aria-label="Rødt kort" title="Rødt kort"><span class="blknapp-card-mark is-red" aria-hidden="true"></span></button>
                            </div>
                            <div class="match-stat-field is-icon-only">
                                <button type="button" data-match-stat-action="motm-toggle" class="blknapp player-motm-btn is-icon${isMotm ? ' is-active' : ''}" data-player-id="${playerIdAttr}" data-player="${playerAttr}" data-active="${isMotm ? 'true' : 'false'}" aria-label="Banens beste" title="Banens beste"><i class="fa-solid fa-crown blknapp-bb-mark" aria-hidden="true"></i></button>
                            </div>
                            <div class="match-stat-field is-icon-only">
                                <button type="button" data-match-stat-action="bench-toggle" class="blknapp player-bench-btn${isBenchOnly ? ' is-active' : ''}" data-player-id="${playerIdAttr}" data-player="${playerAttr}" data-active="${isBenchOnly ? 'true' : 'false'}" aria-label="Kun oppmøtepoeng på benken" title="Benkspiller – kun oppmøtepoeng (15 p), ikke mål, assist eller børs"><span class="blknapp-stack" aria-hidden="true"><span>BE</span><span>NK</span></span></button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        const summaryToggle = div.querySelector('[data-stats-accordion-toggle]');
        if (summaryToggle) summaryToggle.setAttribute('aria-expanded', isAccordionOpen ? 'true' : 'false');
        formList.appendChild(div);
    });

    bindMatchStatsEvents();
    applyMatchStatsSquadFilter(formList);
    // Layout after paint so list width is known (sidebar / zoom).
    requestAnimationFrame(() => layoutMatchStatsListColumns(formList, { force: true }));
    window.updateMatchStatsResultBar();
};

/* No resize re-split: scrollbar / accordion height must not move players between columns. */

window.toggleBenchOnly = function(btn) {
    const isActive = btn.getAttribute('data-active') === 'true';
    const newState = !isActive;
    btn.setAttribute('data-active', newState ? 'true' : 'false');
    btn.classList.toggle('is-active', newState);

    const row = btn.closest('.match-stats-player-row');
    const pitchStats = row ? row.querySelector('.player-pitch-stats') : null;

    if (row) row.classList.toggle('is-bench-only', newState);
    if (pitchStats) pitchStats.classList.toggle('is-disabled', newState);
    syncMatchPlayerStatHint(row);
};

window.toggleCard = function(btn, type) {
    const isActive = btn.getAttribute('data-active') === 'true';
    const newState = !isActive;
    btn.setAttribute('data-active', newState ? 'true' : 'false');
    btn.classList.toggle('is-active', newState);
};

window.resetPlayerMatchStats = async function() {
    const match = (window.activeMatches || []).find(m => m.id === activeDetailsId);
    if (!match) return;

    if (!confirm(
        'Nullstill Spillerbørs for denne kampen?\n\n'
        + 'Dette sletter:\n'
        + '• Kampresultat (inkl. straffespark)\n'
        + '• Min, mål, assist, børs, kort, BB og «Kun oppmøte»\n\n'
        + 'Min kan fylles på nytt fra Live/Bytter.\n\n'
        + 'Vil du fortsette?'
    )) {
        return;
    }

    match.scorers = {};
    match.assists = {};
    match.ratings = {};
    match.minutesPlayed = {};
    match.positionMinutes = {};
    match.positionAssignments = {};
    match.guleKort = [];
    match.rodeKort = [];
    match.benchOnly = {};
    match.motm = null;
    match.result = '';
    delete match.penaltyResult;
    delete match.minutesSource;
    delete match.positionMinutesSource;

    const hasLiveEvents = (
        (Array.isArray(match.liveSubstitutions) && match.liveSubstitutions.length > 0)
        || (Array.isArray(match.liveLineupMoves) && match.liveLineupMoves.length > 0)
        || Boolean(match.liveLocked)
        || Math.max(0, Math.floor(Number(match.liveDurationMinutes) || 0)) > 0
    );

    if (hasLiveEvents) {
        const duration = typeof window.getMatchPlayingTimeDuration === 'function'
            ? window.getMatchPlayingTimeDuration(match)
            : Math.max(90, Math.floor(Number(match.liveDurationMinutes) || 0));
        match.liveDurationMinutes = duration;
        if (typeof window.computeLiveMinutesPlayed === 'function') {
            match.minutesPlayed = window.computeLiveMinutesPlayed(
                match,
                match.liveSubstitutions,
                duration
            ) || {};
            match.minutesSource = 'live';
        }
        if (typeof window.computeLivePositionMinutes === 'function') {
            match.positionMinutes = window.computeLivePositionMinutes(match, duration) || {};
            match.positionMinutesSource = 'live';
        }
    }

    const resetBtn = document.querySelector('.match-stats-reset-btn');
    if (resetBtn) resetBtn.disabled = true;
    setMatchDetailFeedback('[data-stats-save-state]', 'Nullstiller spillerbørs...', 'pending');

    try {
        await window.saveMatchToDatabase(match);
    } catch (error) {
        console.error(error);
        setMatchDetailFeedback('[data-stats-save-state]', error.message || 'Nullstilling feilet', 'error');
        if (resetBtn) resetBtn.disabled = false;
        return;
    }

    if (typeof window.renderPlayerRowForm === 'function') {
        window.renderPlayerRowForm(match);
    }

    const resultBar = document.querySelector('#kampdetaljer-info .match-stats-result-bar');
    if (resultBar && typeof buildMatchStatsResultBarHtml === 'function') {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = buildMatchStatsResultBarHtml(match);
        const nextBar = wrapper.firstElementChild;
        if (nextBar) resultBar.replaceWith(nextBar);
    } else if (typeof window.updateMatchStatsResultBar === 'function') {
        window.updateMatchStatsResultBar();
    }

    syncMatchDetailCardResult(match);
    if (typeof window.refreshMatchLiveSubsLogUi === 'function') {
        window.refreshMatchLiveSubsLogUi(match);
    }

    setMatchDetailFeedback(
        '[data-stats-save-state]',
        hasLiveEvents ? 'Spillerbørs nullstilt · Min fra Live' : 'Spillerbørs nullstilt',
        'success',
        5000
    );
    if (resetBtn) resetBtn.disabled = false;
};

window.savePlayerMatchStats = async function() {
    const match = (window.activeMatches || []).find(m => m.id === activeDetailsId);
    if (!match) return;

    const scorers = {};
    const assists = {};
    const ratings = {};
    const minutesPlayed = {};
    const positionMinutes = {};
    const positionAssignments = {};
    const guleKort = [];
    const rodeKort = [];
    const benchOnly = {};

    document.querySelectorAll('.player-bench-btn').forEach(btn => {
        const playerKey = window.getPlayerStorageKey(window.getPlayerRefFromElement(btn));
        if (!playerKey) return;
        benchOnly[playerKey] = btn.getAttribute('data-active') === 'true';
    });

    document.querySelectorAll('.player-minutes-input').forEach(input => {
        const playerRef = window.getPlayerRefFromElement(input);
        const playerKey = window.getPlayerStorageKey(playerRef);
        if (!playerKey || benchOnly[playerKey] === true) return;
        const raw = String(input.value || '').trim();
        if (raw === '') return;
        const val = Math.max(0, Math.min(120, Math.floor(Number(raw) || 0)));
        if (val > 0) minutesPlayed[playerKey] = val;

        const player = typeof window.findPlayerByRef === 'function'
            ? window.findPlayerByRef(playerRef)
            : null;
        const livePosMap = player
            ? getMatchLiveComputedPositionMinutesMap(match, player)
            : {};
        if (countPositivePositionEntries(livePosMap) > 0) {
            positionMinutes[playerKey] = scaleMatchPositionMinutesMap(livePosMap, val);
            const primaryPos = Object.entries(positionMinutes[playerKey])
                .sort((a, b) => Number(b[1]) - Number(a[1]))[0]?.[0] || '';
            if (primaryPos) {
                positionAssignments[playerKey] = {
                    primary: primaryPos,
                    secondary: '',
                    secondaryFrom: ''
                };
            }
            return;
        }

        const primaryPos = player
            ? getMatchPlayerSpillerborsPosId(match, player)
            : '';
        if (primaryPos) {
            positionAssignments[playerKey] = {
                primary: primaryPos,
                secondary: '',
                secondaryFrom: ''
            };
            positionMinutes[playerKey] = { [primaryPos]: val };
        }
    });

    document.querySelectorAll('.player-goals-input').forEach(input => {
        const val = parseInt(input.value);
        const playerKey = window.getPlayerStorageKey(window.getPlayerRefFromElement(input));
        if (!playerKey || benchOnly[playerKey] === true) return;
        if (val > 0) scorers[playerKey] = val;
    });

    document.querySelectorAll('.player-assists-input').forEach(input => {
        const val = parseInt(input.value);
        const playerKey = window.getPlayerStorageKey(window.getPlayerRefFromElement(input));
        if (!playerKey || benchOnly[playerKey] === true) return;
        if (val > 0) assists[playerKey] = val;
    });

    document.querySelectorAll('.player-rating-select').forEach(select => {
        const val = parseInt(select.value);
        const playerKey = window.getPlayerStorageKey(window.getPlayerRefFromElement(select));
        if (!playerKey || benchOnly[playerKey] === true) return;
        if (val > 0) ratings[playerKey] = val;
    });

    document.querySelectorAll('.player-card-btn').forEach(btn => {
        const playerKey = window.getPlayerStorageKey(window.getPlayerRefFromElement(btn));
        if (!playerKey || benchOnly[playerKey] === true) return;
        if (btn.getAttribute('data-active') === 'true') {
            if (btn.getAttribute('data-type') === 'yellow') guleKort.push(playerKey);
            if (btn.getAttribute('data-type') === 'red') rodeKort.push(playerKey);
        }
    });

    match.scorers = scorers;
    match.assists = assists;
    match.ratings = ratings;
    match.minutesPlayed = minutesPlayed;
    match.minutesSource = 'spillerbors';
    match.positionMinutes = positionMinutes;
    match.positionMinutesSource = 'spillerbors';
    match.positionAssignments = positionAssignments;
    match.guleKort = guleKort;
    match.rodeKort = rodeKort;
    match.benchOnly = benchOnly;

    const activeMotmBtn = document.querySelector('.player-motm-btn[data-active="true"]');
    const motmPlayer = activeMotmBtn ? window.getPlayerStorageKey(window.getPlayerRefFromElement(activeMotmBtn)) : null;
    match.motm = motmPlayer && benchOnly[motmPlayer] !== true ? motmPlayer : null;

    const totalBskGoals = Object.values(scorers).reduce((sum, g) => sum + g, 0);
    const opponentGoals = getMatchStatsOpponentGoalsFromForm(match);
    if (totalBskGoals > 0 || opponentGoals > 0) {
        match.result = buildMatchResultString(totalBskGoals, opponentGoals);
    }

    const penaltyResult = getPenaltyResultFromStatsForm();
    if (penaltyResult) {
        match.penaltyResult = penaltyResult;
    } else {
        delete match.penaltyResult;
    }

    const saveBtn = document.querySelector('.match-stats-save-btn');

    if (saveBtn) saveBtn.disabled = true;
    setMatchDetailFeedback('[data-stats-save-state]', 'Lagrer spillerbørs...', 'pending');

    try {
        await window.saveMatchToDatabase(match);
    } catch (error) {
        console.error(error);
        setMatchDetailFeedback('[data-stats-save-state]', error.message || 'Lagring feilet', 'error');
        if (saveBtn) saveBtn.disabled = false;
        return;
    }

    setMatchDetailFeedback('[data-stats-save-state]', 'Spillerbørs lagret', 'success', 5000);
    if (saveBtn) saveBtn.disabled = false;
    window.updateMatchStatsResultBar();
    syncMatchDetailCardResult(match);
    const card = document.querySelector('#kampdetaljer-info .match-detail-card');
    if (card) {
        const data = getMatchCardPresentation(match);
        card.classList.remove('is-win', 'is-draw', 'is-loss');
        if (data.resultTone) card.classList.add(data.resultTone);
    }
    applyFilters();
    if (typeof window.renderStatistikkSide === 'function') window.renderStatistikkSide();
};
