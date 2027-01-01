function escapeDashboardHtml(value) {
    if (typeof window.escapeModalHtml === 'function') {
        return window.escapeModalHtml(value);
    }
    return String(value || '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
}

function escapeDashboardJsString(value) {
    return typeof window.escapeModalJsString === 'function'
        ? window.escapeModalJsString(value)
        : String(value || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function bindDashboardEvents() {
    ['hjem-now', 'hjem-hero-match-container', 'hjem-bottom-widgets', 'hjem-coach-focus', 'hjem-season-pulse', 'hjem-season-summary'].forEach((containerId) => {
        const container = document.getElementById(containerId);
        if (!container || container.dataset.dashboardEventsBound === 'true') return;

        container.dataset.dashboardEventsBound = 'true';
        container.addEventListener('click', (event) => {
            const actionEl = event.target.closest('[data-dashboard-action]');
            if (!actionEl) return;

            const action = actionEl.dataset.dashboardAction;
            if (action === 'match-alert' || action === 'session-injury' || action === 'add-match') {
                event.stopPropagation();
            }

            if (action === 'open-match') {
                const matchId = actionEl.dataset.matchId;
                if (matchId) window.goToMatchDetails(matchId);
            } else if (action === 'match-alert') {
                window.showDashboardAlertModal();
            } else if (action === 'add-match') {
                if (typeof window.openActivityModal === 'function') {
                    window.openActivityModal('Kamp');
                }
            } else if (action === 'open-kamper-tab') {
                switchTab('kamper');
            } else if (action === 'open-statistikk') {
                const year = Number(actionEl.dataset.seasonYear);
                if (Number.isFinite(year)) window.statsKampYearFilter = year;
                switchTab('statistikk');
            } else if (action === 'open-season-pulse') {
                const year = Number(actionEl.dataset.seasonYear);
                if (Number.isFinite(year)) window.statsKampYearFilter = year;
                window.statsLagSection = 'kampdata';
                switchTab('statistikk');
            } else if (action === 'open-roster-plan') {
                if (typeof window.setRosterMode === 'function') window.setRosterMode('plan2027');
                switchTab('tropp');
            } else if (action === 'open-followup') {
                const year = Number(actionEl.dataset.seasonYear);
                if (Number.isFinite(year)) window.statsKampYearFilter = year;
                window.statsLagSection = 'spillerdata';
                if (typeof window.openStatsKampPanel === 'function') window.openStatsKampPanel('oppfolging');
                switchTab('statistikk');
                window.setTimeout(() => {
                    const panel = document.querySelector('#stats-oppfolging-slot [data-stats-panel="oppfolging"]');
                    if (panel && typeof panel.scrollIntoView === 'function') {
                        panel.scrollIntoView({ block: 'start' });
                    }
                }, 350);
            } else if (action === 'open-injured') {
                if (typeof window.setRosterMode === 'function') window.setRosterMode('now');
                if (typeof window.setPlayerStatusFilter === 'function') window.setPlayerStatusFilter('skadet');
                switchTab('tropp');
            } else if (action === 'open-training-start') {
                const year = Number(actionEl.dataset.seasonYear);
                if (Number.isFinite(year)) window.statsKampYearFilter = year;
                window.statsLagSection = 'treningsdata';
                switchTab('statistikk');
            } else if (action === 'open-player') {
                const year = Number(actionEl.dataset.seasonYear);
                const playerName = actionEl.dataset.playerName;
                if (Number.isFinite(year)) window.statsKampYearFilter = year;
                if (playerName && typeof window.goToPlayerAnalysis === 'function') {
                    window.goToPlayerAnalysis(playerName);
                }
            } else if (action === 'open-calendar-date') {
                const date = actionEl.dataset.eventDate;
                if (date) window.goToCalendarDate(date);
            } else if (action === 'open-training-session') {
                const eventId = actionEl.dataset.eventId;
                if (eventId && typeof window.openTrainingSession === 'function') {
                    window.openTrainingSession(eventId);
                }
            } else if (action === 'session-injury') {
                window.showSessionInjuryModal();
            }
        });
        container.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;

            const card = event.target.closest('[data-dashboard-action][role="button"]');
            if (!card || event.target.closest('button[data-dashboard-action]')) return;

            event.preventDefault();
            card.click();
        });
    });
}

window.goToMatchDetails = function(matchId) {
    if (!matchId) return;
    window.pendingMatchDetailsBackTab = window.currentTab || 'hjem';
    if (typeof window.showMatchDetails === 'function') {
        window.showMatchDetails(matchId);
        return;
    }
    switchTab('kamper', { skipHistory: true });
};

window.goToCalendarDate = function(dateStr) {
    if (dateStr) {
        const [year, month, day] = dateStr.split('-').map(Number);
        if (year && month && day) {
            window.pendingCalendarDateStr = dateStr;
        }
    }

    switchTab('oppmote');
};

window.goToPlayerAnalysis = function(playerName) {
    switchTab('statistikk');

    if (typeof window.switchStatTab === 'function') {
        window.switchStatTab('spillere');
    }

    if (playerName && typeof window.openSpillerDetail === 'function') {
        window.openSpillerDetail(playerName);
    } else if (typeof window.renderSpillereView === 'function') {
        window.renderSpillereView();
    }
};

window.activateDashboardCardFromKeyboard = function(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.currentTarget.click();
};

window.updateDashboard = function() {
    const matches = Array.isArray(window.activeMatches) ? window.activeMatches : [];
    const today = hjemTodayKey();
    const upcoming = matches
        .filter((m) => {
            const date = String(m.date || '').slice(0, 10);
            if (!date || date < today) return false;
            const regularScore = typeof window.getMatchRegularScore === 'function'
                ? window.getMatchRegularScore(m)
                : window.parseScore(m.result);
            return regularScore === null;
        })
        .sort((a, b) => new Date(a.date) - new Date(b.date));

    const heroContainer = document.getElementById('hjem-hero-match-container');
    const seasonModel = window.buildHjemSeasonModel();

    bindDashboardEvents();
    if (typeof window.bindMatchListEvents === 'function') {
        window.bindMatchListEvents();
    }

    if (heroContainer) {
        if (upcoming.length > 0 && typeof window.buildMatchDetailCardHtml === 'function') {
            heroContainer.classList.remove('is-absent');
            const nm = upcoming[0];
            const dashboardAlerts = typeof window.buildMatchAlertData === 'function' ? window.buildMatchAlertData(nm) : [];
            window._dashboardAlertPopupData = dashboardAlerts;

            /* Keep existing hero DOM on tab revisit (swipe back) — recreating <img> crests flickers */
            const existingMatchId = heroContainer.querySelector('[data-match-id]')?.getAttribute('data-match-id');
            const heroAlreadyCurrent = Boolean(
                existingMatchId
                && String(existingMatchId) === String(nm.id)
                && heroContainer.querySelector('.is-battle-hero')
            );

            if (!heroAlreadyCurrent) {
                heroContainer.classList.remove('is-absent');
                heroContainer.innerHTML = window.buildMatchDetailCardHtml(nm, {
                    extraClass: 'h-full hjem-card hjem-card-mid',
                    clickable: true,
                    showWatermark: true,
                    battleHero: true,
                    showHeroNav: false,
                    hideEdit: true
                });
            }
            const heroCard = heroContainer.querySelector('.match-detail-card');
            if (heroCard && !heroCard.querySelector('.hjem-result-gem')) {
                heroCard.querySelector('.hjem-mark')?.remove();
                heroCard.classList.add('hjem-has-plaque');
                const plaque = document.createElement('span');
                plaque.className = 'hjem-result-gem';
                plaque.textContent = 'Neste kamp';
                heroCard.insertBefore(plaque, heroCard.firstChild);
            }
            heroCard?.querySelector('.hjem-action.is-cue')?.remove();
        } else if (upcoming.length > 0) {
            const nm = upcoming[0];
            heroContainer.innerHTML = `
                <article data-dashboard-action="open-match" data-match-id="${escapeDashboardHtml(nm.id)}" role="button" tabindex="0" class="match-detail-card dashboard-next-match-card dashboard-click-card h-full">
                    <div class="match-detail-card-top relative z-10">
                        <div class="match-detail-meta">
                            <i class="fa-regular fa-calendar-days"></i>
                            <span>Neste kamp</span>
                        </div>
                    </div>
                    <div class="match-detail-main relative z-10">
                        <span class="match-detail-time">${escapeDashboardHtml(nm.opponent || 'Motstander')}</span>
                    </div>
                </article>
            `;
            heroContainer.classList.remove('is-absent');
        } else {
            heroContainer.innerHTML = '';
            heroContainer.classList.add('is-absent');
        }
    }

    if (typeof window.updateHjemWidget === 'function') window.updateHjemWidget();
    window.renderHjemSeasonSummary(seasonModel);
};

window.getPositionCategoryFromPos1 = function(pos1) {
    if (!pos1) return null;
    const normalized = String(pos1).trim();
    if (normalized === 'Keeper' || normalized.toLowerCase().includes('keeper')) return 'K';
    if (['Høyre bekk', 'Venstre bekk', 'Høyre stopper', 'Venstre stopper'].includes(normalized)) return 'F';
    if (['Spiss', 'Playmaker', 'Høyre kant', 'Venstre kant'].includes(normalized)) return 'A';
    return 'M';
};

window.buildNextSessionAttendanceStats = function(event) {
    const teamName = event?.team || event?.matchGroup;
    const allActivePlayers = (window.activePlayers || []).filter(p => window.isPlayerInCurrentSquadPool(p));
    const scopedPlayers = teamName
        ? allActivePlayers.filter(p => p.spillerLag === teamName)
        : allActivePlayers;
    const baseSquad = scopedPlayers.length ? scopedPlayers : allActivePlayers;
    const squadPlayers = baseSquad.filter(p => (
        typeof window.isPlayerOnRosterForActivity !== 'function'
        || window.isPlayerOnRosterForActivity(p, event)
    ));
    const squadSize = squadPlayers.length || baseSquad.length;

    const positionCounts = { K: 0, F: 0, M: 0, A: 0 };
    const injuredReady = [];
    const attendingRefs = typeof window.getAttendingPlayerRefs === 'function'
        ? window.getAttendingPlayerRefs(event?.attendance)
        : Object.keys(event?.attendance || {}).filter(ref => event.attendance[ref] === true);

    attendingRefs.forEach(ref => {
        const player = typeof window.findPlayerByRef === 'function' ? window.findPlayerByRef(ref) : null;
        if (!player || player.isGuest) return;

        const category = window.getPositionCategoryFromPos1(player.pos1);
        if (category) positionCounts[category] += 1;

        const injuryInfo = typeof window.getPlayerInjuryInfo === 'function'
            ? window.getPlayerInjuryInfo(player)
            : { isInjured: false, type: 'frisk' };
        if (injuryInfo.isInjured) {
            injuredReady.push({
                id: player.id,
                navn: player.navn,
                type: injuryInfo.type,
                label: injuryInfo.label,
                shortLabel: injuryInfo.shortLabel,
                skadeNotat: player.skadeNotat || '',
                skadeFraDato: player.skadeFraDato || '',
                skadeTilDato: player.skadeTilDato || ''
            });
        }
    });

    const møttOppAntall = attendingRefs.length;
    const lowAttendanceThreshold = Math.max(8, Math.ceil(squadSize * 0.45));
    let fractionTone = 'good';
    if (positionCounts.K === 0) fractionTone = 'critical';
    else if (møttOppAntall < lowAttendanceThreshold) fractionTone = 'warning';

    injuredReady.sort((a, b) => {
        const typeOrder = { langvarig: 0, 'dag-til-dag': 1 };
        const typeDiff = (typeOrder[a.type] ?? 2) - (typeOrder[b.type] ?? 2);
        if (typeDiff !== 0) return typeDiff;
        return (a.navn || '').localeCompare(b.navn || '', 'no', { sensitivity: 'base' });
    });

    const hasLangvarigInjury = injuredReady.some(p => p.type === 'langvarig');
    const injuryTone = hasLangvarigInjury ? 'critical' : 'warning';

    return {
        møttOppAntall,
        squadSize,
        positionCounts,
        injuredReady,
        fractionTone,
        injuryTone
    };
};

window.updateHjemWidget = function() {
    const bottomContainer = document.getElementById('hjem-bottom-widgets');
    if (!bottomContainer) return;

    bindDashboardEvents();

    const events = Array.isArray(window.activeEvents) ? window.activeEvents : [];
    const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    const upcomingEvents = events.filter(e => e.date >= todayStr).sort((a, b) => a.date.localeCompare(b.date));

    let sessionWidgetHtml = '';
    if (upcomingEvents.length > 0) {
        const ne = upcomingEvents[0];
        const isTraining = ne.type === 'Trening';
        const canOpenSession = isTraining || ne.type === 'Annet';
        const eventTypeLabel = isTraining ? 'Trening' : (ne.type || 'Aktivitet');
        const sessionStats = window.buildNextSessionAttendanceStats(ne);
        const dateParts = String(ne.date || '').split('-');
        const dateLabel = dateParts.length === 3 && dateParts[0]
            ? `${dateParts[2]}.${dateParts[1]}.${dateParts[0].slice(2)}`
            : 'Dato ikke satt';
        const timeLabel = ne.time || '--:--';
        const countdownLabel = hjemSessionCountdownLabel(ne.date, ne.time);
        const locationLabel = ne.location || 'Ikke satt';
        const hasSessionAttendance = typeof window.hasRegisteredAttendance === 'function'
            ? window.hasRegisteredAttendance(ne.attendance)
            : false;
        const sessionObligation = typeof window.getTrainingObligationLabel === 'function'
            ? window.getTrainingObligationLabel(ne)
            : '';

        window._sessionInjuryPopupData = sessionStats.injuredReady.length ? sessionStats.injuredReady : [];

        const cardActionAttrs = canOpenSession
            ? `data-dashboard-action="open-training-session" data-event-id="${escapeDashboardHtml(ne.id)}"`
            : `data-dashboard-action="open-calendar-date" data-event-date="${escapeDashboardHtml(ne.date)}"`;

        const attendanceText = hasSessionAttendance
            ? `${sessionStats.møttOppAntall} påmeldt`
            : 'Oppmøte ikke registrert';
        const injuryText = sessionStats.injuredReady.length === 1
            ? '1 skadet'
            : `${sessionStats.injuredReady.length} skadet`;
        const injuryChip = sessionStats.injuredReady.length
            ? `<button type="button" class="match-detail-battle-chip" data-dashboard-action="session-injury" aria-label="Vis skadede på økten"><i class="fa-solid fa-user-injured" aria-hidden="true"></i><span>${escapeDashboardHtml(injuryText)}</span></button>`
            : '';
        const obligationChip = sessionObligation
            ? `<div class="match-detail-battle-chip" title="${escapeDashboardHtml(sessionObligation)}"><i class="fa-solid fa-flag" aria-hidden="true"></i><span>${escapeDashboardHtml(sessionObligation)}</span></div>`
            : '';
        sessionWidgetHtml = `
            <article class="match-detail-card is-battle-hero hjem-has-plaque h-full hjem-card dashboard-click-card" ${cardActionAttrs} role="button" tabindex="0" aria-label="Neste økt ${escapeDashboardHtml(dateLabel)} ${escapeDashboardHtml(timeLabel)} ${escapeDashboardHtml(eventTypeLabel)}">
                <span class="hjem-result-gem">Neste økt</span>
                <div class="dashboard-next-match-watermark" aria-hidden="true"><i class="fa-solid fa-stopwatch"></i></div>
                <div class="match-detail-card-top relative z-10">
                    <div class="match-detail-meta">
                        <i class="fa-regular fa-calendar-days" aria-hidden="true"></i>
                        <span>${escapeDashboardHtml(dateLabel)}</span>
                    </div>
                    <div class="match-detail-top-chips">
                        <div class="match-detail-chip match-detail-type-chip" aria-label="${escapeDashboardHtml(eventTypeLabel)}">
                            <i class="fa-solid fa-stopwatch" aria-hidden="true"></i>
                            <span>${escapeDashboardHtml(eventTypeLabel)}</span>
                        </div>
                    </div>
                </div>
                <div class="match-detail-battle relative z-10">
                    <div class="match-detail-center match-detail-battle-center is-upcoming">
                        <span class="match-detail-time match-detail-battle-clock">${escapeDashboardHtml(timeLabel)}</span>
                        ${countdownLabel ? `<span class="match-detail-sub">${escapeDashboardHtml(countdownLabel)}</span>` : ''}
                    </div>
                    <div class="match-detail-battle-info">
                        <div class="match-detail-battle-chip" title="${escapeDashboardHtml(locationLabel)}"><i class="fa-solid fa-location-dot" aria-hidden="true"></i><span>${escapeDashboardHtml(locationLabel)}</span></div>
                        <div class="match-detail-battle-chip" title="${escapeDashboardHtml(attendanceText)}"><i class="fa-solid fa-user-check" aria-hidden="true"></i><span>${escapeDashboardHtml(attendanceText)}</span></div>
                        ${obligationChip}
                        ${injuryChip}
                    </div>
                </div>
            </article>
        `;
    } else {
        sessionWidgetHtml = '';
        bottomContainer.classList.add('is-absent');
    }

    if (sessionWidgetHtml) bottomContainer.classList.remove('is-absent');
    bottomContainer.innerHTML = sessionWidgetHtml;
    if (typeof window.renderHjemSeasonSummary === 'function') {
        window.renderHjemSeasonSummary();
    }
    if (typeof window.renderHjemOperations === 'function') {
        window.renderHjemOperations();
    }
};

const HJEM_LEAGUE_TITLE = 'NFF 5.div. avd.2';
const HJEM_CUP_TITLE = 'Obos Cup';

function hjemSessionCountdownLabel(dateStr, timeStr) {
    const parts = String(dateStr || '').split('-').map(Number);
    if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) return '';
    const clock = String(timeStr || '').split(':').map(Number);
    const target = new Date(parts[0], parts[1] - 1, parts[2], Number.isFinite(clock[0]) ? clock[0] : 0, Number.isFinite(clock[1]) ? clock[1] : 0);
    const diffMs = target.getTime() - Date.now();
    if (diffMs <= 0) return 'Nå';
    const totalMin = Math.floor(diffMs / 60000);
    const days = Math.floor(totalMin / (60 * 24));
    const hours = Math.floor((totalMin % (60 * 24)) / 60);
    if (days >= 1) return `Om ${days}d ${hours}t`;
    const mins = totalMin % 60;
    if (hours >= 1) return `Om ${hours}t ${mins}m`;
    return `Om ${Math.max(mins, 1)}m`;
}

function hjemTodayKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function hjemPlanDateParts(dateStr) {
    const parts = String(dateStr || '').split('-').map(Number);
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];
    const months = ['jan', 'feb', 'mars', 'apr', 'mai', 'juni', 'juli', 'aug', 'sep', 'okt', 'nov', 'des'];
    if (!year || !month || !day || !months[month - 1]) return null;
    return {
        day: String(day),
        month: months[month - 1].slice(0, 3).toUpperCase(),
        label: year === new Date().getFullYear()
            ? `${day}. ${months[month - 1]}`
            : `${day}. ${months[month - 1]} ${year}`
    };
}

function hjemUpcomingYearPlan(limit = 3) {
    const today = hjemTodayKey();
    const matches = Array.isArray(window.activeMatches) ? window.activeMatches : [];
    return (Array.isArray(window.yearPlanEvents) ? window.yearPlanEvents : [])
        .map(item => typeof window.normalizeYearPlanItem === 'function' ? window.normalizeYearPlanItem(item) : null)
        .filter(item => {
            if (!item || item.date < today) return false;
            if (item.matchId && matches.some(match => match.id === item.matchId)) return false;
            return true;
        })
        .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.title.localeCompare(b.title, 'nb'))
        .slice(0, limit);
}

function hjemMatchCountsForYear(match, year) {
    if (!match) return false;
    const team = typeof window.getStatsTeamFilter === 'function' ? window.getStatsTeamFilter() : 'Alle';
    if (team && team !== 'Alle' && match.matchGroup && match.matchGroup !== team) return false;
    if (typeof window.isTreningskamp === 'function' && window.isTreningskamp(match)) return false;
    if (typeof window.activityBelongsToStatsYear === 'function' && !window.activityBelongsToStatsYear(match, year)) return false;
    return true;
}

function hjemMatchTone(match) {
    const outcome = typeof window.getMatchOutcomeScore === 'function'
        ? window.getMatchOutcomeScore(match)
        : (typeof window.getMatchRegularScore === 'function' ? window.getMatchRegularScore(match) : null);
    if (!outcome) return 'U';
    if (outcome.bsk > outcome.opponent) return 'S';
    if (outcome.bsk < outcome.opponent) return 'T';
    return 'U';
}

function hjemPlayedCountingMatches(year) {
    return (Array.isArray(window.activeMatches) ? window.activeMatches : [])
        .filter((match) => {
            if (!hjemMatchCountsForYear(match, year)) return false;
            if (typeof window.isHistoricalActivity === 'function' && !window.isHistoricalActivity(match)) return false;
            const regular = typeof window.getMatchRegularScore === 'function'
                ? window.getMatchRegularScore(match)
                : null;
            return Boolean(regular);
        })
        .sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

function hjemHasUpcomingMatch(year) {
    const today = hjemTodayKey();
    return (Array.isArray(window.activeMatches) ? window.activeMatches : []).some((match) => {
        if (!hjemMatchCountsForYear(match, year)) return false;
        const date = String(match.date || '').slice(0, 10);
        if (!date || date < today) return false;
        const regular = typeof window.getMatchRegularScore === 'function'
            ? window.getMatchRegularScore(match)
            : null;
        return !regular;
    });
}

function hjemHasUpcomingMandatoryTraining(year) {
    const today = hjemTodayKey();
    return (Array.isArray(window.activeEvents) ? window.activeEvents : []).some((event) => {
        if (!event || event.type !== 'Trening') return false;
        const date = String(event.date || '').slice(0, 10);
        if (!date || date < today) return false;
        const season = typeof window.getExplicitActivitySeasonYear === 'function'
            ? window.getExplicitActivitySeasonYear(event)
            : null;
        if (season !== year) return false;
        return typeof window.isMandatoryTraining === 'function' && window.isMandatoryTraining(event);
    });
}

function hjemSeasonHasTraining(year) {
    return typeof window.seasonHasTrainingActivity === 'function' && window.seasonHasTrainingActivity(year);
}

function hjemMandatoryStart(year) {
    return typeof window.getMandatoryTrainingStart === 'function' ? window.getMandatoryTrainingStart(year) : '';
}

function hjemPlanSummary(year) {
    if (typeof window.readRosterPlanSummary !== 'function') {
        return { year, counts: { Uavklart: 0, Fortsetter: 0, Slutter: 0, 'Ny spiller': 0 }, total: 0 };
    }
    return window.readRosterPlanSummary(year);
}

function hjemResolvePhase(activeYear) {
    const nextYear = activeYear + 1;
    const playedActive = hjemPlayedCountingMatches(activeYear).length;
    const playedNext = hjemPlayedCountingMatches(nextYear).length;
    const upcomingActiveMatch = hjemHasUpcomingMatch(activeYear);
    const upcomingActiveMandatory = hjemHasUpcomingMandatoryTraining(activeYear);
    const nextHasPrep = hjemSeasonHasTraining(nextYear)
        || Boolean(hjemMandatoryStart(nextYear))
        || hjemHasUpcomingMatch(nextYear);
    const activeHasPrep = hjemSeasonHasTraining(activeYear)
        || Boolean(hjemMandatoryStart(activeYear))
        || upcomingActiveMatch;
    const nextPlan = hjemPlanSummary(nextYear);

    if (playedActive === 0 && activeHasPrep) {
        return {
            id: 'oppkjoring',
            year: activeYear,
            title: `Oppkjøring ${activeYear}`,
            detail: 'Ingen tellende kamper ennå'
        };
    }
    if (upcomingActiveMatch || upcomingActiveMandatory) {
        return {
            id: 'sesong',
            year: activeYear,
            title: `Sesong ${activeYear}`,
            detail: ''
        };
    }
    if (playedNext === 0 && nextHasPrep) {
        return {
            id: 'oppkjoring',
            year: nextYear,
            title: `Oppkjøring ${nextYear}`,
            detail: `Aktiv sesong er fortsatt ${activeYear}`
        };
    }
    if (nextPlan.total > 0) {
        const closed = playedActive > 0 ? `${activeYear} avsluttet · ` : '';
        return {
            id: 'pause',
            year: activeYear,
            title: 'Sesongpause',
            detail: `${closed}${nextYear} planlegges`
        };
    }
    if (playedActive > 0) {
        return {
            id: 'sesong',
            year: activeYear,
            title: `Sesong ${activeYear}`,
            detail: 'Ingen kommende kamp'
        };
    }
    return {
        id: 'sesong',
        year: activeYear,
        title: `Sesong ${activeYear}`,
        detail: 'Ingen tellende kamper ennå'
    };
}

function hjemTrainingStartStatus(year, alwaysShow) {
    const described = typeof window.describeMandatoryTrainingStart === 'function'
        ? window.describeMandatoryTrainingStart(year)
        : null;
    if (!described) return null;
    if (described.set || alwaysShow || hjemSeasonHasTraining(year)) return described;
    return null;
}

window.getHjemTrainingStartYear = function() {
    const activeYear = typeof window.getActiveSeasonYear === 'function'
        ? window.getActiveSeasonYear()
        : new Date().getFullYear();
    const phase = hjemResolvePhase(activeYear);
    const year = phase.id === 'oppkjoring' ? phase.year : (phase.id === 'pause' ? activeYear + 1 : activeYear);
    const from = window.TRAINING_MANDATORY_MODEL_FROM_YEAR || 2027;
    return year >= from ? year : from;
};

function hjemFollowUpCount(activeYear) {
    if (typeof window.buildStatsFollowUps !== 'function') return null;
    const previous = window.statsKampYearFilter;
    window.statsKampYearFilter = activeYear;
    try {
        const team = typeof window.getStatsTeamFilter === 'function' ? window.getStatsTeamFilter() : 'Alle';
        const result = window.buildStatsFollowUps(team);
        return Number(result?.activePlayerCount) || 0;
    } catch (error) {
        console.warn('Kunne ikke lese oppfølging til forsiden.', error);
        return null;
    } finally {
        window.statsKampYearFilter = previous;
    }
}

function hjemInjuredSquadCount() {
    const team = typeof window.getStatsTeamFilter === 'function' ? window.getStatsTeamFilter() : 'Alle';
    return (Array.isArray(window.activePlayers) ? window.activePlayers : []).filter((player) => {
        if (typeof window.isPlayerInCurrentSquadPool === 'function' && !window.isPlayerInCurrentSquadPool(player)) return false;
        if (team && team !== 'Alle' && player.spillerLag !== team) return false;
        const info = typeof window.getPlayerInjuryInfo === 'function' ? window.getPlayerInjuryInfo(player) : null;
        return Boolean(info?.isInjured);
    }).length;
}

function hjemPulseForYear(year) {
    const rows = hjemPlayedCountingMatches(year).map((match) => {
        const regular = typeof window.getMatchRegularScore === 'function'
            ? window.getMatchRegularScore(match)
            : null;
        return {
            tone: hjemMatchTone(match),
            gf: regular ? regular.bsk : 0,
            ga: regular ? regular.opponent : 0,
            opponent: match.opponent || 'Motstander',
            result: match.result || ''
        };
    });
    const last = rows.slice(-5);
    return {
        year,
        count: rows.length,
        wins: rows.filter(row => row.tone === 'S').length,
        draws: rows.filter(row => row.tone === 'U').length,
        losses: rows.filter(row => row.tone === 'T').length,
        goalsFor: rows.reduce((sum, row) => sum + row.gf, 0),
        goalsAgainst: rows.reduce((sum, row) => sum + row.ga, 0),
        last
    };
}

window.buildHjemFrontModel = function() {
    const activeYear = typeof window.getActiveSeasonYear === 'function'
        ? window.getActiveSeasonYear()
        : new Date().getFullYear();
    const phase = hjemResolvePhase(activeYear);
    const nextPlan = hjemPlanSummary(activeYear + 1);
    const namedPlan = window.ROSTER_PLAN_YEAR && window.ROSTER_PLAN_YEAR !== nextPlan.year
        ? hjemPlanSummary(window.ROSTER_PLAN_YEAR)
        : nextPlan;
    const plan = nextPlan.total > 0 ? nextPlan : (namedPlan.total > 0 ? namedPlan : nextPlan);
    const trainingYear = phase.id === 'oppkjoring' ? phase.year : (phase.id === 'pause' ? activeYear + 1 : activeYear);
    const trainingStart = hjemTrainingStartStatus(trainingYear, phase.id !== 'sesong');
    return {
        activeYear,
        teamName: typeof window.getPrimaryTeamName === 'function' ? window.getPrimaryTeamName() : 'BSK',
        phase,
        plan,
        trainingStart,
        followUpCount: hjemFollowUpCount(activeYear),
        injuredCount: hjemInjuredSquadCount(),
        pulse: hjemPulseForYear(activeYear)
    };
};

function hjemActionButton(attrs, icon, label) {
    return `<button type="button" class="blknapp hjem-action" ${attrs} aria-label="${escapeDashboardHtml(label)}"><i class="fa-solid ${icon}" aria-hidden="true"></i></button>`;
}

function hjemFocusStrong(label) {
    return `<strong>${escapeDashboardHtml(label)}</strong>`;
}

function hjemFocusFollowText(count) {
    if (count == null) return 'Oppfølging er ikke tilgjengelig nå.';
    const n = Number(count) || 0;
    if (n === 0) return `${hjemFocusStrong('Ingen spillere')} krever oppfølging nå`;
    const phrase = n === 1 ? '1 spiller' : `${n} spillere`;
    return `Vi har ${hjemFocusStrong(phrase)} som kan kreve oppfølging.`;
}

function hjemFocusPlanText(count) {
    const n = Number(count) || 0;
    if (n === 0) return `${hjemFocusStrong('Ingen spillere')} har uavklart status`;
    const phrase = n === 1 ? '1 spiller' : `${n} spillere`;
    return `${hjemFocusStrong(phrase)} har uavklart status.`;
}

function hjemFocusInjuryText(count) {
    const n = Number(count) || 0;
    if (n === 0) return `${hjemFocusStrong('Ingen skadede spillere')} i troppen`;
    const phrase = n === 1 ? '1 skadet spiller' : `${n} skadede spillere`;
    return `Vi har ${hjemFocusStrong(phrase)} i troppen.`;
}

function hjemFocusCard(options) {
    const gem = `<span class="hjem-note-gem is-${options.gem}" aria-hidden="true"><i class="fa-solid ${options.icon}"></i></span>`;
    const chevron = options.action
        ? `<span class="hjem-focus-chevron" aria-hidden="true"><i class="fa-solid fa-chevron-right"></i></span>`
        : '';
    const inner = `<span class="hjem-focus-topline">${gem}<span class="hjem-note-title">${escapeDashboardHtml(options.title)}</span>${chevron}</span><span class="hjem-note-sub">${options.text}</span>`;
    if (!options.action) {
        return `<article class="hjem-note-card is-${options.tone} is-static">${inner}</article>`;
    }
    const yearAttr = options.year == null ? '' : ` data-season-year="${escapeDashboardHtml(options.year)}"`;
    return `<button type="button" class="hjem-note-card is-${options.tone}" data-dashboard-action="${options.action}"${yearAttr}>${inner}</button>`;
}

function hjemKeepInlineTokens(text) {
    return escapeDashboardHtml(text).replace(
        /\d+(?:\s*[–—-]\s*\d+)+/g,
        (token) => `<span class="hjem-keep">${token}</span>`
    );
}

function hjemFoldText(value) {
    return String(value || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

function hjemPlanCoveredByMatch(plan, matches) {
    if (!plan) return false;
    if (plan.matchId && matches.some(match => String(match.id) === String(plan.matchId))) return true;
    const title = hjemFoldText(plan.title);
    return matches.some(match => {
        if (String(match.date || '').slice(0, 10) !== plan.date) return false;
        const opponent = hjemFoldText(match.opponent);
        const token = opponent.split(/\s+/).find(part => part.length > 2) || '';
        return Boolean(token && title.includes(token));
    });
}

function hjemJourneyKind(title, source) {
    const text = hjemFoldText(title);
    if (text.includes('kickoff')) return 'kickoff';
    if (text.includes('seriestart')) return 'seriestart';
    if (text.includes('ferie')) return 'ferie';
    if (source === 'match' || text.includes('kamp')) return 'kamp';
    if (source === 'training' || text.includes('trening')) return 'trening';
    return 'annet';
}

function hjemJourneyIcon(kind) {
    const icons = {
        kickoff: 'assets/img/hjem-ikon-kickoff.jpg',
        trening: 'assets/img/hjem-ikon-trening.jpg',
        kamp: 'assets/img/hjem-ikon-kamp.jpg',
        seriestart: 'assets/img/hjem-ikon-seriestart.jpg',
        ferie: 'assets/img/hjem-ikon-ferie.jpg',
        annet: 'assets/img/hjem-ikon-annet.jpg'
    };
    return icons[kind] || icons.annet;
}

function hjemDaysUntil(dateStr) {
    const parts = String(dateStr || '').split('-').map(Number);
    if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(parts[0], parts[1] - 1, parts[2]);
    return Math.round((target.getTime() - today.getTime()) / 86400000);
}

function hjemWeekdayDate(dateStr) {
    const parts = String(dateStr || '').split('-').map(Number);
    if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) return '';
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    const weekday = date.toLocaleDateString('nb-NO', { weekday: 'long' });
    const month = date.toLocaleDateString('nb-NO', { month: 'long' });
    const label = `${weekday} ${parts[2]}. ${month}`;
    return label.charAt(0).toUpperCase() + label.slice(1);
}

function hjemShortStopDate(dateStr) {
    const parts = String(dateStr || '').split('-').map(Number);
    const months = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];
    if (parts.length < 3 || !months[parts[1] - 1]) return '';
    return `${parts[2]}. ${months[parts[1] - 1]}`;
}

function hjemJourneyItems(limit = 4) {
    const today = hjemTodayKey();
    const matches = (Array.isArray(window.activeMatches) ? window.activeMatches : []).filter(match => {
        const date = String(match.date || '').slice(0, 10);
        if (!date || date < today) return false;
        const score = typeof window.getMatchRegularScore === 'function'
            ? window.getMatchRegularScore(match)
            : null;
        return !score;
    });
    const items = [];

    matches.forEach(match => {
        const title = String(match.opponent || 'Kamp').trim() || 'Kamp';
        items.push({
            date: String(match.date || '').slice(0, 10),
            time: String(match.time || '').trim(),
            title,
            note: '',
            kind: 'kamp',
            action: 'open-match',
            matchId: match.id,
            eventId: '',
            sortTitle: title
        });
    });

    (Array.isArray(window.activeEvents) ? window.activeEvents : []).forEach(event => {
        const date = String(event.date || '').slice(0, 10);
        if (!date || date < today) return;
        const type = String(event.type || '').trim();
        const title = type === 'Trening' ? 'Trening' : (String(event.title || type || 'Aktivitet').trim() || 'Aktivitet');
        items.push({
            date,
            time: String(event.time || '').trim(),
            title,
            note: '',
            kind: hjemJourneyKind(title, type === 'Trening' ? 'training' : 'event'),
            action: (type === 'Trening' || type === 'Annet') ? 'open-training-session' : 'open-calendar-date',
            matchId: '',
            eventId: event.id || '',
            sortTitle: title
        });
    });

    (Array.isArray(window.yearPlanEvents) ? window.yearPlanEvents : [])
        .map(item => typeof window.normalizeYearPlanItem === 'function' ? window.normalizeYearPlanItem(item) : null)
        .filter(item => item && item.date >= today && !hjemPlanCoveredByMatch(item, matches))
        .forEach(item => {
            items.push({
                date: item.date,
                time: item.time || '',
                title: item.title,
                note: item.notes || '',
                kind: hjemJourneyKind(item.title, 'plan'),
                action: 'open-calendar-date',
                matchId: '',
                eventId: '',
                sortTitle: item.title
            });
        });

    return items
        .sort((a, b) => a.date.localeCompare(b.date) || String(a.time).localeCompare(String(b.time)) || a.sortTitle.localeCompare(b.sortTitle, 'nb'))
        .slice(0, limit);
}

function hjemJourneyActionAttrs(item) {
    if (item.action === 'open-match') {
        return `data-dashboard-action="open-match" data-match-id="${escapeDashboardHtml(item.matchId)}"`;
    }
    if (item.action === 'open-training-session' && item.eventId) {
        return `data-dashboard-action="open-training-session" data-event-id="${escapeDashboardHtml(item.eventId)}"`;
    }
    return `data-dashboard-action="open-calendar-date" data-event-date="${escapeDashboardHtml(item.date)}"`;
}

function hjemCountdownCopy(item) {
    const days = hjemDaysUntil(item.date);
    const title = item.title;
    if (days == null) return { count: '', label: title };
    if (days <= 0) return { count: 'I dag', label: title };
    if (days === 1) return { count: '1', label: `dag til ${title}` };
    return { count: String(days), label: `dager til ${title}` };
}

window.renderHjemOperations = function() {
    const nowSlot = document.getElementById('hjem-now');
    const focusSlot = document.getElementById('hjem-coach-focus');
    const pulseSlot = document.getElementById('hjem-season-pulse');
    if (!nowSlot && !focusSlot && !pulseSlot) return;
    const model = window.buildHjemFrontModel();
    const year = model.activeYear;

    if (nowSlot) {
        const journey = hjemJourneyItems(4);
        const next = journey[0] || null;
        const countdown = next ? hjemCountdownCopy(next) : null;
        const when = next
            ? `${hjemWeekdayDate(next.date)}${next.time ? ` · ${next.time}` : ''}`
            : '';
        const stops = journey.map((item, index) => {
            const label = `${hjemShortStopDate(item.date)}${item.time ? `, ${item.time}` : ''}, ${item.title}`;
            return `
            <li>
                <button type="button" class="hjem-count-stop${index === 0 ? ' is-target' : ''}" ${hjemJourneyActionAttrs(item)} aria-label="${escapeDashboardHtml(label)}">
                    <img class="hjem-count-icon" src="${hjemJourneyIcon(item.kind)}" alt="">
                    <span class="hjem-count-stop-copy">
                        <span class="hjem-count-stop-date">${escapeDashboardHtml(hjemShortStopDate(item.date))}</span>
                        <strong>${escapeDashboardHtml(item.title)}</strong>
                    </span>
                </button>
            </li>`;
        }).join('');
        const hero = next ? `
            <button type="button" class="hjem-count-hero" ${hjemJourneyActionAttrs(next)} aria-label="${escapeDashboardHtml(`${countdown.count} ${countdown.label}, ${when}`)}">
                <span class="hjem-count-number">${escapeDashboardHtml(countdown.count)}</span>
                <span class="hjem-count-label">${escapeDashboardHtml(countdown.label)}</span>
                <span class="hjem-count-when">${escapeDashboardHtml(when)}</span>
                ${next.note ? `<span class="hjem-count-note">${escapeDashboardHtml(next.note)}</span>` : ''}
            </button>` : `
            <p class="hjem-count-empty">Ingen kommende aktiviteter</p>`;
        nowSlot.innerHTML = `
            <section class="hjem-now" aria-label="Akkurat nå">
                <article class="hjem-count-board">
                    <p class="hjem-count-phase">${escapeDashboardHtml(model.phase.title)}</p>
                    ${hero}
                    ${stops ? `<ol class="hjem-count-path">${stops}</ol>` : ''}
                </article>
            </section>`;
    }

    if (focusSlot) {
        const followCount = model.followUpCount;
        const rows = [hjemFocusCard({
            tone: 'orange',
            gem: 'orange',
            icon: 'fa-triangle-exclamation',
            title: 'Oppfølging',
            text: hjemFocusFollowText(followCount),
            action: followCount == null ? '' : 'open-followup',
            year: followCount == null ? null : year
        })];
        if (model.plan.total > 0) {
            rows.push(hjemFocusCard({
                tone: 'plan',
                gem: 'gold',
                icon: 'fa-users',
                title: `Troppsplan ${model.plan.year}`,
                text: hjemFocusPlanText(model.plan.counts.Uavklart),
                action: 'open-roster-plan'
            }));
        }
        rows.push(hjemFocusCard({
            tone: 'injury',
            gem: 'injury',
            icon: 'fa-user-injured',
            title: 'Skadet',
            text: hjemFocusInjuryText(model.injuredCount),
            action: 'open-injured'
        }));
        focusSlot.innerHTML = `
            <section class="hjem-focus" aria-label="Trenerfokus">
                <article class="match-detail-card dashboard-next-match-card hjem-focus-board">
                    <header class="hjem-board-head">
                        <span class="hjem-board-mark" aria-hidden="true"><i class="fa-solid fa-clipboard-list"></i></span>
                        <h2>Trenerfokus</h2>
                    </header>
                    <div class="hjem-note-list">
                        ${rows.join('')}
                    </div>
                </article>
            </section>`;
    }

    if (pulseSlot) {
        const pulse = model.pulse;
        const recordValue = `${pulse.wins} – ${pulse.draws} – ${pulse.losses}`;
        const facts = pulse.count ? `
            <div class="hjem-metric-grid">
                <div class="hjem-metric">
                    <strong class="hjem-metric-value">${pulse.count}</strong>
                    <span class="hjem-metric-label">${pulse.count === 1 ? 'Kamp' : 'Kamper'}</span>
                </div>
                <div class="hjem-metric is-record">
                    <strong class="hjem-metric-value">${escapeDashboardHtml(recordValue)}</strong>
                    <span class="hjem-metric-label">Seier · uavgjort · tap</span>
                </div>
                <div class="hjem-metric">
                    <strong class="hjem-metric-value">${pulse.goalsFor}–${pulse.goalsAgainst}</strong>
                    <span class="hjem-metric-label">Mål</span>
                </div>
            </div>
            ${pulse.last.length ? `<div class="hjem-form"><span>Siste ${pulse.last.length === 5 ? 'fem' : pulse.last.length}</span><ol>${pulse.last.map(row => `<li class="is-${String(row.tone || 'U').toLowerCase()}" title="${escapeDashboardHtml(`${row.opponent} ${row.gf}–${row.ga}`)}">${escapeDashboardHtml(`${row.gf}–${row.ga}`)}</li>`).join('')}</ol></div>` : ''}` : `
            <p class="hjem-pulse-empty">Ingen tellende kamper ennå</p>`;
        pulseSlot.innerHTML = `
            <section class="hjem-pulse" aria-label="Sesongpuls ${year}">
                <article class="hjem-pulse-board">
                    <header class="hjem-board-head">
                        <span class="hjem-board-mark" aria-hidden="true"><i class="fa-solid fa-chart-line"></i></span>
                        <h2>Sesongpuls ${year}</h2>
                    </header>
                    ${facts}
                </article>
            </section>`;
    }
};

const HJEM_SEASON_NUMBER_WORDS = [
    '', 'én', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti',
    'elleve', 'tolv', 'tretten', 'fjorten', 'femten', 'seksten', 'sytten', 'atten', 'nitten', 'tjue'
];

const HJEM_SEASON_FORMATIONS = [
    { label: '3-4-1-2', pattern: /3[\s-]?4[\s-]?1[\s-]?2|\b3412\b/i },
    { label: '3-2-3-2', pattern: /3[\s-]?2[\s-]?3[\s-]?2|\b3232\b/i },
    { label: '4-4-2', pattern: /4[\s-]?4[\s-]?2|\b442\b/i },
    { label: '4-5-1', pattern: /4[\s-]?5[\s-]?1|\b451\b/i },
    { label: '3-5-2', pattern: /3[\s-]?5[\s-]?2|\b352\b/i },
    { label: '4-3-3', pattern: /4[\s-]?3[\s-]?3|\b433\b/i }
];

function hjemSeasonWord(count) {
    const n = Number(count) || 0;
    return HJEM_SEASON_NUMBER_WORDS[n] || String(n);
}

function hjemSeasonSeire(count) {
    const n = Number(count) || 0;
    return n === 1 ? `${hjemSeasonWord(1)} seier` : `${hjemSeasonWord(n)} seire`;
}

function hjemSeasonLongDate(dateStr) {
    const parts = String(dateStr || '').split('-').map(Number);
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];
    if (!year || !month || !day) return '';
    const date = new Date(year, month - 1, day);
    const monthName = date.toLocaleDateString('nb-NO', { month: 'long' });
    return `${day}. ${monthName}`;
}

function hjemSeasonMonthName(dateStr) {
    const parts = String(dateStr || '').split('-').map(Number);
    if (!parts[0] || !parts[1] || !parts[2]) return '';
    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('nb-NO', { month: 'long' });
}

function hjemSeasonQuote(text) {
    const parts = String(text || '')
        .trim()
        .split(/(?<=[.!?])\s+/)
        .map(sentence => sentence.replace(/\s+/g, ' ').trim())
        .filter(Boolean);
    for (let index = parts.length - 1; index >= 0; index -= 1) {
        const sentence = parts[index];
        if (sentence.length >= 40 && sentence.length <= 180) return sentence;
    }
    return '';
}

function hjemSeasonFormationHits(text) {
    const source = String(text || '');
    const hits = [];
    HJEM_SEASON_FORMATIONS.forEach((formation) => {
        const re = new RegExp(formation.pattern.source, formation.pattern.flags.includes('g')
            ? formation.pattern.flags
            : `${formation.pattern.flags}g`);
        let match;
        while ((match = re.exec(source))) {
            const from = Math.max(0, match.index - 90);
            const to = Math.min(source.length, match.index + match[0].length + 90);
            const windowText = source.slice(from, to);
            hits.push({
                label: formation.label,
                landed: /funger|utmerket|full kontroll/i.test(windowText)
            });
            if (match.index === re.lastIndex) re.lastIndex += 1;
        }
    });
    return hits;
}

function hjemSeasonFormationShift(rows) {
    const mentionCounts = {};
    let earlyLabel = '';
    let shift = null;
    rows.forEach((row) => {
        const hits = hjemSeasonFormationHits(row.notesText);
        hits.forEach((hit) => {
            mentionCounts[hit.label] = (mentionCounts[hit.label] || 0) + 1;
        });
        if (!earlyLabel) {
            const leader = Object.entries(mentionCounts).sort((a, b) => b[1] - a[1])[0];
            if (leader && leader[1] >= 2) earlyLabel = leader[0];
        }
        if (earlyLabel && !shift) {
            const landed = hits.find(hit => hit.landed && hit.label !== earlyLabel);
            if (landed) shift = { from: earlyLabel, to: landed.label, row };
        }
    });
    return shift;
}

function hjemSeasonRecordPhrase(list) {
    const wins = list.filter(row => row.tone === 'S').length;
    const draws = list.filter(row => row.tone === 'U').length;
    const losses = list.filter(row => row.tone === 'T').length;
    const parts = [];
    if (wins) parts.push(hjemSeasonSeire(wins));
    if (draws) parts.push(draws === 1 ? 'én uavgjort' : `${hjemSeasonWord(draws)} uavgjort`);
    if (losses) parts.push(losses === 1 ? 'ett tap' : `${hjemSeasonWord(losses)} tap`);
    if (parts.length <= 1) return parts[0] || '';
    if (parts.length === 2) return `${parts[0]} og ${parts[1]}`;
    return `${parts.slice(0, -1).join(', ')} og ${parts[parts.length - 1]}`;
}

function hjemSeasonPenaltyClause(row) {
    const score = String(row.penalty || '').replace(/(\d)\s*-\s*(\d)/, '$1–$2');
    if (!score) return '';
    return row.tone === 'S'
        ? `, og videre etter ${score} på straffespark`
        : `, etter ${score} på straffespark`;
}

function hjemSeasonCupCard(rows) {
    const cup = rows.filter(row => row.type === 'Cup');
    if (!cup.length) return null;
    const record = hjemSeasonRecordPhrase(cup);
    if (!record) return null;
    const featured = cup
        .filter(row => row.quote)
        .sort((a, b) => (b.gf + b.ga) - (a.gf + a.ga))[0] || null;
    const last = cup[cup.length - 1];
    let lead = `I cupen ble det ${record}.`;
    if (last && last.tone === 'T' && (!featured || String(last.id) !== String(featured.id))) {
        const where = last.venue === 'Borte' ? 'borte mot' : (last.venue === 'Hjemme' ? 'hjemme mot' : 'mot');
        const when = hjemSeasonLongDate(last.date);
        lead += ` Ute etter ${last.gf}–${last.ga} ${where} ${last.opponent}${when ? `, ${when}` : ''}.`;
    }
    const match = featured ? {
        id: featured.id,
        line: `${featured.gf}–${featured.ga} mot ${featured.opponent}, ${hjemSeasonLongDate(featured.date)}${hjemSeasonPenaltyClause(featured)}.`,
        quote: featured.quote
    } : null;
    return { lead, match };
}

function hjemSeasonRunPhrase(list) {
    const wins = list.filter(row => row.tone === 'S').length;
    const draws = list.filter(row => row.tone === 'U').length;
    const losses = list.filter(row => row.tone === 'T').length;
    const goalsFor = list.reduce((sum, row) => sum + row.gf, 0);
    const goalsAgainst = list.reduce((sum, row) => sum + row.ga, 0);
    const goals = `${goalsFor}–${goalsAgainst} i mål`;
    if (wins === list.length) return `${hjemSeasonSeire(wins)} på rad og ${goals}`;
    const parts = [hjemSeasonSeire(wins)];
    if (draws) parts.push(draws === 1 ? 'én uavgjort' : `${hjemSeasonWord(draws)} uavgjort`);
    if (losses) parts.push(losses === 1 ? 'ett tap' : `${hjemSeasonWord(losses)} tap`);
    return `${parts.join(', ')} og ${goals}`;
}

function hjemSeasonStatementSentence(rows) {
    const win = rows.find(row => row.type === 'Serie' && row.tone === 'S' && /oldenborg/i.test(row.opponent));
    if (!win) return '';
    const when = hjemSeasonLongDate(win.date);
    const where = win.venue === 'Borte' ? 'borte ' : (win.venue === 'Hjemme' ? 'hjemme ' : '');
    return `En av de store kampene var seieren ${where}mot tabelleneren ${win.opponent}, ${win.gf}–${win.ga}${when ? `, ${when}` : ''}.`;
}

function hjemSeasonAfterFormationSentence(rows) {
    const shift = hjemSeasonFormationShift(rows);
    if (!shift?.row?.date) return '';
    const after = rows.filter(row => row.type === 'Serie' && row.date > shift.row.date);
    if (!after.length) return '';
    const when = hjemSeasonLongDate(shift.row.date);
    const against = shift.row.opponent ? ` mot ${shift.row.opponent}` : '';
    const dated = when ? `, ${when}` : '';
    return `Formasjonen ble byttet fra ${shift.from} til ${shift.to}${against}${dated}. I serien etter det ble det ${hjemSeasonRunPhrase(after)}.`;
}

function hjemSeasonPlace(venue) {
    if (venue === 'Borte') return 'Borte mot';
    if (venue === 'Hjemme') return 'Hjemme mot';
    return 'Mot';
}

window.buildHjemSeasonModel = function() {
    const year = typeof window.getStatsActiveSeasonYear === 'function'
        ? window.getStatsActiveSeasonYear()
        : new Date().getFullYear();
    const team = typeof window.getStatsTeamFilter === 'function' ? window.getStatsTeamFilter() : 'Alle';
    const rows = (Array.isArray(window.activeMatches) ? window.activeMatches : [])
        .filter((match) => {
            if (team && team !== 'Alle' && match.matchGroup && match.matchGroup !== team) return false;
            if (typeof window.isTreningskamp === 'function' && window.isTreningskamp(match)) return false;
            if (typeof window.activityBelongsToStatsYear === 'function' && !window.activityBelongsToStatsYear(match, year)) return false;
            if (typeof window.isHistoricalActivity === 'function' && !window.isHistoricalActivity(match)) return false;
            return true;
        })
        .map((match) => {
            const regular = typeof window.getMatchRegularScore === 'function'
                ? window.getMatchRegularScore(match)
                : null;
            if (!regular) return null;
            const outcome = typeof window.getMatchOutcomeScore === 'function'
                ? window.getMatchOutcomeScore(match)
                : regular;
            let tone = 'U';
            if (outcome.bsk > outcome.opponent) tone = 'S';
            else if (outcome.bsk < outcome.opponent) tone = 'T';
            const venue = typeof window.getMatchVenue === 'function'
                ? window.getMatchVenue(match)
                : (match.venue || '');
            return {
                id: match.id,
                date: match.date,
                opponent: String(match.opponent || 'Motstander').replace(/\s+/g, ' ').trim() || 'Motstander',
                type: String(match.matchType || '').trim(),
                venue,
                gf: regular.bsk,
                ga: regular.opponent,
                tone,
                penalty: String(match.penaltyResult || '').trim(),
                quote: hjemSeasonQuote(match.notes && match.notes.positive),
                positiveNote: String(match.notes?.positive || ''),
                notesText: `${match.notes?.positive || ''}\n${match.notes?.challenge || ''}`
            };
        })
        .filter(Boolean)
        .sort((a, b) => String(a.date).localeCompare(String(b.date)));

    if (rows.length < 6) return null;

    let winless = 0;
    while (winless < rows.length && rows[winless].tone !== 'S') winless += 1;
    const sentences = [];
    if (winless >= 4) {
        sentences.push(`De ${hjemSeasonWord(winless)} første kampene ga ingen seier.`);
        const worst = rows.slice(0, winless)
            .filter(row => row.tone === 'T')
            .sort((a, b) => (a.gf - a.ga) - (b.gf - b.ga))[0];
        if (worst && (worst.ga - worst.gf) >= 3) {
            sentences.push(`${hjemSeasonPlace(worst.venue)} ${worst.opponent} ble det ${worst.gf}–${worst.ga}.`);
        }
    }

    const half = Math.floor(rows.length / 2);
    const firstHalfWins = rows.slice(0, rows.length - half).filter(row => row.tone === 'S').length;
    const secondHalfWins = rows.slice(rows.length - half).filter(row => row.tone === 'S').length;
    const last = rows[rows.length - 1];
    const monthKey = String(last.date || '').slice(0, 7);
    const winsByMonth = {};
    rows.forEach((row) => {
        const key = String(row.date || '').slice(0, 7);
        if (!key) return;
        if (row.tone === 'S') winsByMonth[key] = (winsByMonth[key] || 0) + 1;
    });
    const monthWins = winsByMonth[monthKey] || 0;
    const otherMonthWins = Object.entries(winsByMonth)
        .filter(([key]) => key !== monthKey)
        .reduce((max, [, wins]) => Math.max(max, wins), 0);
    const monthName = monthWins >= 3 && monthWins >= otherMonthWins
        ? hjemSeasonMonthName(last.date)
        : '';

    if (half >= 4 && secondHalfWins > firstHalfWins) {
        const closing = monthName ? `, og ${monthName} alene ga ${hjemSeasonWord(monthWins)}` : '';
        sentences.push(`De ${hjemSeasonWord(half)} siste ga ${hjemSeasonSeire(secondHalfWins)}${closing}.`);
    } else if (monthName) {
        const name = monthName.charAt(0).toUpperCase() + monthName.slice(1);
        sentences.push(`${name} alene ga ${hjemSeasonSeire(monthWins)}.`);
    }

    const series = rows.filter(row => row.type === 'Serie');
    if (series.length) {
        const wins = series.filter(row => row.tone === 'S').length;
        const draws = series.filter(row => row.tone === 'U').length;
        const losses = series.filter(row => row.tone === 'T').length;
        const stillOpen = (Array.isArray(window.activeMatches) ? window.activeMatches : []).some((match) => {
            if (typeof window.activityBelongsToStatsYear === 'function' && !window.activityBelongsToStatsYear(match, year)) return false;
            if (typeof window.isTreningskamp === 'function' && window.isTreningskamp(match)) return false;
            if (match.matchType !== 'Serie') return false;
            const score = typeof window.getMatchRegularScore === 'function' ? window.getMatchRegularScore(match) : null;
            return !score;
        });
        sentences.unshift(`Serien ${stillOpen ? 'står' : 'endte'} ${wins}–${draws}–${losses}.`);
    }

    const afterFormation = hjemSeasonAfterFormationSentence(rows);
    if (afterFormation) sentences.push(afterFormation);
    const statement = hjemSeasonStatementSentence(rows);
    if (statement) sentences.push(statement);

    const story = sentences.join(' ');
    const notes = '';
    const cup = hjemSeasonCupCard(rows);
    const matches = cup && cup.match ? [cup.match] : [];

    if (!story && !notes && !cup && !matches.length) return null;
    return { year, story, notes, cupLead: cup ? cup.lead : '', matches };
};

window.renderHjemSeasonSummary = function(existingModel) {
    const slot = document.getElementById('hjem-season-summary');
    if (!slot) return;
    const model = existingModel === undefined ? window.buildHjemSeasonModel() : existingModel;
    if (!model) {
        slot.innerHTML = '';
        slot.classList.add('is-absent');
        return;
    }

    const year = escapeDashboardHtml(model.year);
    const paragraphs = [model.story, model.notes].filter(Boolean).map(text => (
        `<p>${hjemKeepInlineTokens(text)}</p>`
    )).join('');
    const matchRows = model.matches.map(match => `
        <article data-dashboard-action="open-match" data-match-id="${escapeDashboardHtml(match.id)}" role="button" tabindex="0" class="hjem-season-row dashboard-click-card">
            <p class="hjem-season-row-line">${hjemKeepInlineTokens(match.line)}</p>
            ${match.quote ? `<p class="hjem-season-quote">«${hjemKeepInlineTokens(match.quote)}»</p>` : ''}
        </article>
    `).join('');

    slot.classList.remove('is-absent');
    const leagueBox = `
        <article data-dashboard-action="open-statistikk" data-season-year="${year}" role="button" tabindex="0" class="hjem-season-box is-league dashboard-click-card">
            <span class="hjem-season-plaque">NFF SERIE 5.DIV.</span>
            ${paragraphs}
        </article>`;
    const cupBox = (model.cupLead || matchRows) ? `
        <article class="hjem-season-box is-cup">
            <span class="hjem-season-plaque is-gold">OBOS CUP</span>
            ${model.cupLead ? `<p class="hjem-season-cup-lead">${hjemKeepInlineTokens(model.cupLead)}</p>` : ''}
            ${matchRows}
        </article>` : '';
    slot.innerHTML = `
        <section class="hjem-season" aria-label="Sesongoppsummering ${year}">
            <article class="hjem-pulse-board hjem-season-board">
                <header class="hjem-board-head">
                    <span class="hjem-board-mark" aria-hidden="true"><i class="fa-solid fa-book-open"></i></span>
                    <h2>Sesongoppsummering ${year}</h2>
                </header>
                <div class="hjem-season-boxes">
                    ${leagueBox}
                    ${cupBox}
                </div>
            </article>
        </section>
    `;
};
