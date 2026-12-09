(function() {
    const clubLogos = [
        {
            id: 'fagerborg',
            name: 'Fagerborg Ballklubb',
            aliases: ['Fagerborg', 'Fagerborg BK', 'Fagerborg Ballklubb'],
            logo: 'assets/img/clubs/fagerborg-20260627.png'
        },
        {
            id: 'baekkelaget',
            name: 'Bækkelaget',
            aliases: ['Bækkelaget', 'Bækkelaget SK', 'Bækkelagets Sportsklub', 'BSK'],
            logo: 'assets/img/clubs/baekkelaget-20260627.png'
        },
        {
            id: 'brosundet',
            name: 'FK Brosundet',
            aliases: ['Brosundet', 'FK Brosundet'],
            logo: 'assets/img/clubs/brosundet-20261209.png'
        },
        {
            id: 'asker-2',
            name: 'Asker 2',
            aliases: ['Asker 2', 'Asker Fotball 2'],
            logo: 'assets/img/clubs/asker-2-20261209.png'
        },
        {
            id: 'rilindja',
            name: 'Rilindja',
            aliases: ['Rilindja', 'Rilindja IL', 'Rilindja IL Oslo'],
            logo: 'assets/img/clubs/rilindja-20261209.png'
        },
        {
            id: 'gruner',
            name: 'Grüner',
            aliases: ['Grüner', 'Gruner', 'Grüner B', 'Gruner B', 'Grüner Allianse'],
            logo: 'assets/img/clubs/gruner-20261209.png'
        },
        {
            id: 'ovrevoll-hosle',
            name: 'Øvrevoll Hosle',
            aliases: ['Øvrevoll Hosle', 'Ovrevoll Hosle', 'ØHIL', 'OHIL'],
            logo: 'assets/img/clubs/ovrevoll-hosle-20261209.png'
        },
        {
            id: 'manglerud-star',
            name: 'Manglerud Star',
            aliases: ['Manglerud Star', 'Manglerud Star 2', 'Manglerud Star Fotball'],
            logo: 'assets/img/clubs/manglerud-star-20261209.png'
        },
        {
            id: 'nih',
            name: 'NIH',
            aliases: ['NIH', 'Norges idrettshøgskole', 'Norges Idrettshøgskole'],
            logo: 'assets/img/clubs/nih-20261209.png'
        },
        {
            id: 'furuset',
            name: 'Furuset IF',
            aliases: ['Furuset', 'Furuset IF', 'Furuset Fotball'],
            logo: 'assets/img/clubs/furuset-20260627.png'
        },
        {
            id: 'hoybraten-stovner',
            name: 'Høybråten og Stovner IL',
            aliases: [
                'Høybråten og Stovner',
                'Høybråten og Stovner IL',
                'Høybråten Stovner',
                'Høybr/Stovn',
                'Hoybraten og Stovner',
                'HSIL'
            ],
            logo: 'assets/img/clubs/hoybraten-stovner-20260627.png'
        },
        {
            id: 'jusstudentene',
            name: 'Jusstudentene',
            aliases: ['Jusstudentene', 'Jusstudentenes IK', 'JIK'],
            logo: 'assets/img/clubs/jusstudentene-20260627.png'
        },
        {
            id: 'klemetsrud',
            name: 'Klemetsrud IL',
            aliases: ['Klemetsrud', 'Klemetsrud IL', 'KIL'],
            logo: 'assets/img/clubs/klemetsrud-20260627.png'
        },
        {
            id: 'korsvoll',
            name: 'Korsvoll IL',
            aliases: ['Korsvoll', 'Korsvoll IL'],
            logo: 'assets/img/clubs/korsvoll-20260627.png'
        },
        {
            id: 'frigg',
            name: 'Frigg Oslo FK',
            aliases: ['Frigg', 'Frigg 2', 'Frigg Oslo', 'Frigg Oslo FK', 'Frigg Fotballklubb'],
            logo: 'assets/img/clubs/frigg-20260627.png'
        },
        {
            id: 'majorstuen',
            name: 'Majorstuen FK',
            aliases: ['Majorstuen', 'Majorstuen FK'],
            logo: 'assets/img/clubs/majorstuen-20260627.png'
        },
        {
            id: 'wam-kam',
            name: 'Wam-Kam FK',
            aliases: ['Wam-Kam', 'Wam Kam', 'Wam-Kam FK', 'Wam Kam FK'],
            logo: 'assets/img/clubs/wam-kam-20260627.png'
        },
        {
            id: 'oslo-city',
            name: 'Oslo City FC',
            aliases: ['Oslo City', 'Oslo City FC'],
            logo: 'assets/img/clubs/oslo-city-20260627.png'
        },
        {
            id: 'oldenborg',
            name: 'Oldenborg IL',
            aliases: ['Oldenborg', 'Oldenborg IL', 'Oldenborg Idrettsselskab'],
            logo: 'assets/img/clubs/oldenborg-20260627.png'
        },
        {
            id: 'lyn',
            name: 'SFK Lyn',
            aliases: [
                'Lyn',
                'SFK Lyn',
                'Lyn Oslo',
                'Lyn Fotball',
                'Ski- og Fotballklubben Lyn'
            ],
            logo: 'assets/img/clubs/lyn-20260904.png'
        }
    ];

    function normalizeClubName(value) {
        return String(value || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/\b(fk|bk|fotball|ballklubb|idrettslag|il)\b/g, '')
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    }

    function escapeClubLogoHtml(value) {
        return String(value || '').replace(/[&<>"']/g, char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[char]));
    }

    window.getClubLogoByName = function(name) {
        const normalizedName = normalizeClubName(name);
        if (!normalizedName) return null;

        return clubLogos.find(club =>
            [club.name, ...(club.aliases || [])].some(alias => normalizeClubName(alias) === normalizedName)
        ) || null;
    };

    window.buildClubLogoImgHtml = function(name, className = 'club-logo-img') {
        const club = window.getClubLogoByName(name);
        if (!club) return '';

        /* Crests are above-the-fold on Hjem/battle — eager avoids lazy-load flicker mid-swipe */
        const isCrest = /crest|battle/i.test(String(className || ''));
        const loading = isCrest ? 'eager' : 'lazy';
        const decoding = isCrest ? 'sync' : 'async';

        return `<img src="${escapeClubLogoHtml(club.logo)}" alt="" aria-hidden="true" loading="${loading}" decoding="${decoding}" class="${escapeClubLogoHtml(className)}">`;
    };
})();
