function fb_safe(v, fallback){
	return (v === undefined || v === null || v === '') ? (fallback === undefined ? '-' : fallback) : v;
}
function fb_arr(v){ return Array.isArray(v) ? v : []; }
function fb_esc(v){ return (v === undefined || v === null) ? '' : (v + ''); }
function fb_fitDismissals() {
    var dismissals = document.querySelectorAll('.fb-p-dismiss');
    dismissals.forEach(function (el) {
        var fontSize = 0.72;
        el.style.fontSize = fontSize + 'em';
        while (el.scrollWidth > el.clientWidth && fontSize > 0.45) {
            fontSize -= 0.02;
            el.style.fontSize = fontSize + 'em';
        }
    });
}

function ispl_teamScore(inn){
	var ts = (fb_statVal(inn, 'TEAM_SCORE') + '').trim();
	var wk = parseInt(fb_safe(inn ? inn.totalWickets : 0, '0'), 10) || 0;
	var m = ts.match(/^(\d+)\s*-\s*(\d+)$/);
	if(m){ return { runs: m[1], wkts: parseInt(m[2], 10) }; }
	if(/^\d+$/.test(ts)){ return { runs: ts, wkts: wk }; } 
	return { runs: fb_safe(inn ? inn.totalRuns : 0, '0'), wkts: wk };
}
function fb_findSquadName(dataToProcess, playerId){
	var lists = [
		fb_arr(dataToProcess.setup.homeSquad), fb_arr(dataToProcess.setup.homeOtherSquad), fb_arr(dataToProcess.setup.homeSubstitutes),
		fb_arr(dataToProcess.setup.awaySquad), fb_arr(dataToProcess.setup.awayOtherSquad), fb_arr(dataToProcess.setup.awaySubstitutes)
	];
	var found = null;
	lists.forEach(function(list){
		list.forEach(function(p){ if(p.playerId == playerId){ found = fb_playerName(p); } });
	});
	return found;
}

/* ---------- ISPL only: powerplay window helpers (logged values from match file) ---------- */
function ispl_overToBalls(val, ballsPerOver){
	if(val === undefined || val === null || (val + '').trim() === ''){ return null; }
	var p = (val + '').trim().split('.');
	return ((parseInt(p[0], 10) || 0) * ballsPerOver) + (parseInt(p[1], 10) || 0);
}

function ispl_isPowerplayActive(inn, oversStat, ballsPerOver){
	if(!inn){ return false; }
	var bowled = ispl_overToBalls(oversStat, ballsPerOver);
	if(bowled === null){ return false; }
	var keys = ['first', 'second', 'third'];
	for(var i = 0; i < keys.length; i++){
		var s = ispl_overToBalls(inn[keys[i] + 'PowerplayStartOver'], ballsPerOver);
		var e = ispl_overToBalls(inn[keys[i] + 'PowerplayEndOver'], ballsPerOver);
		if(s === null || e === null || e <= s){ continue; }   /* not logged */
		if(bowled >= s && bowled < e){ return true; }
	}
	return false;
}

function fb_currentInning(dataToProcess){

    if(!dataToProcess || !dataToProcess.match || !Array.isArray(dataToProcess.match.inning)){
        return null;
    }
    var innings = dataToProcess.match.inning;
    if(window.FRUIT_DISPLAY_INNING_NUMBER === undefined){
        window.FRUIT_DISPLAY_INNING_NUMBER = null;
    }
    var currentLoggerInning = null;
    innings.forEach(function(inn){
        if(String(inn.isCurrentInning || '').toUpperCase() === 'YES'){
            currentLoggerInning = inn;
        }
    });
    if(currentLoggerInning && String(currentLoggerInning.inningStatus || '').toLowerCase() === 'start'
    ){
        window.FRUIT_DISPLAY_INNING_NUMBER = currentLoggerInning.inningNumber;
    }

    if(window.FRUIT_DISPLAY_INNING_NUMBER === null){
        var startedInnings = innings.filter(function(inn){
            return String(inn.inningStatus || '').toLowerCase() === 'start';
        });
        if(startedInnings.length > 0){
            startedInnings.sort(function(a,b){
                return Number(a.inningNumber || 0) -  Number(b.inningNumber || 0);
            });
            window.FRUIT_DISPLAY_INNING_NUMBER = startedInnings[startedInnings.length - 1].inningNumber;
        }
    }
	
    if(window.FRUIT_DISPLAY_INNING_NUMBER !== null){
        var displayInning = null;
        innings.forEach(function(inn){
            if(Number(inn.inningNumber) === Number(window.FRUIT_DISPLAY_INNING_NUMBER)
            ){
                displayInning = inn;
            }
        });
        if(displayInning){
            return displayInning;
        }
    }
    return currentLoggerInning;
}

function fb_numberClass(value) {
    var text = String(value == null ? '' : value).trim();
    var length = text.length;
    if (length <= 4) {
        return 'fb-number-normal';
    }
    if (length === 5) {
        return 'fb-number-small-1';
    }
    if (length === 6) {
        return 'fb-number-small-2';
    }
    if (length === 7) {
        return 'fb-number-small-3';
    }
    return 'fb-number-small-4';
}

function fb_rbClass(runs, balls) 
{
    var textLength =
        String(runs == null ? '' : runs).length +
        String(balls == null ? '' : balls).length;

    if (textLength <= 4) {
        return 'fb-rb-normal';
    }

    if (textLength <= 6) {
        return 'fb-rb-small-1';
    }

    if (textLength <= 8) {
        return 'fb-rb-small-2';
    }

    return 'fb-rb-small-3';
}

function fb_inningByNumber(dataToProcess, num){
	var res = null;
	fb_arr(dataToProcess.match.inning).forEach(function(inn){ if(inn.inningNumber == num){ res = inn; } });
	return res;
}

function fb_statVal(inn, key){
	if(!inn || !inn.stats){ return ''; }
	for(var k in inn.stats){ if(k == key){ return inn.stats[k]; } }
	return '';
}

function fb_playerName(player) {
    if (!player) return '-';

    var tickerName = player.ticker_name || '';
    var abbreviatedName = player.abbrv_Name || '';

    if (tickerName.length > 12 && abbreviatedName) {
        return abbreviatedName;
    }

    return tickerName || '-';
}

function fb_formatHowOut(dataToProcess, bc) {
    if (!bc) return '';
    var text = bc.howOutText || '';
    if (!text || !dataToProcess || !dataToProcess.setup) {
        return text;
    }

    var players = [];
    var playerMap = {};
    function addPlayer(p) {
        if (!p) return;

        var playerId = p.playerId;
        if (playerId !== undefined && playerId !== null && playerId !== '') {
            playerMap[playerId] = p;
        } else if (p.ticker_name) {
            players.push(p);
        }
    }
    var squadLists = [ fb_arr(dataToProcess.setup.homeSquad), fb_arr(dataToProcess.setup.homeOtherSquad), fb_arr(dataToProcess.setup.homeSubstitutes),
        fb_arr(dataToProcess.setup.awaySquad), fb_arr(dataToProcess.setup.awayOtherSquad), fb_arr(dataToProcess.setup.awaySubstitutes)];

    squadLists.forEach(function(list) {
        list.forEach(function(p) {
            addPlayer(p);
        });
    });
    fb_arr(dataToProcess.match && dataToProcess.match.inning).forEach(function(inn) {
        fb_arr(inn.battingCard).forEach(function(bcItem) {
            if (bcItem && bcItem.player) {
                addPlayer(bcItem.player);
            }
        });
        fb_arr(inn.bowlingCard).forEach(function(bocItem) {
            if (bocItem && bocItem.player) {
                addPlayer(bocItem.player);
            }
        });
    });
    if (bc.howOutBowler && bc.howOutBowler.playerId) {
        addPlayer(bc.howOutBowler);
    }

    if (bc.howOutFielder && bc.howOutFielder.playerId) {
        addPlayer(bc.howOutFielder);
    }
    for (var id in playerMap) {
        if (playerMap.hasOwnProperty(id)) {
            players.push(playerMap[id]);
        }
    }
    var uniquePlayers = [];
    var seenTickers = {};

    players.forEach(function(p) {
        if (!p || !p.ticker_name) return;
        var ticker = (p.ticker_name + '').trim();
        if (!ticker) return;
        var key = ticker.toUpperCase();
        if (!seenTickers[key]) {
            seenTickers[key] = true;
            uniquePlayers.push(p);
        }
    });
    uniquePlayers.sort(function(a, b) {
        return (b.ticker_name || '').length -  (a.ticker_name || '').length;
    });
    uniquePlayers.forEach(function(p) {
        var ticker = (p.ticker_name || '').trim();
        if (!ticker) return;
        var displayName = fb_playerName(p);
        if (!displayName || displayName === ticker) {
            return;
        }
        var escapedTicker = ticker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        var regex = new RegExp(escapedTicker, 'gi');
        text = text.replace(regex, displayName);
    });
    return text;
}
function fb_teamName(dataToProcess, teamId){
	if(teamId == dataToProcess.setup.homeTeamId){ return dataToProcess.setup.homeTeam.teamName4; }
	if(teamId == dataToProcess.setup.awayTeamId){ return dataToProcess.setup.awayTeam.teamName4; }
	return '';
}

/* ball-by-ball chip*/
function fb_ballChip(raw){

    var txt = (raw + '').trim();
    txt = txt.replace(/PENALTY_[YN]/gi, 'PN');
    txt = txt.replace(/PN_[YN]/gi, 'PN');
    var cls = 'fb-ball';
    if (/^w$/i.test(txt)) {
        cls += ' wicket';
    }
	else if (/^4$/.test(txt) || /^6$/.test(txt) || /^9$/.test(txt)) {
	    cls += ' boundary';
	}
    else if (/wd|nb/i.test(txt)) {
        cls += ' extra';
    }
    return '<span class="' + cls + '">' + fb_esc(txt) + '</span>';
}

/* Required Run Rate*/
function fb_generateRunRate(runs, overs, balls, numberOfDecimals, ballsPerOver){
	var run_rate = '';
	var decimals = (numberOfDecimals === 1) ? 1 : 2;
	var total_balls = (overs * ballsPerOver) + balls;

	if(total_balls > 0){
		var run_rate_val = (runs / total_balls) * ballsPerOver;
		run_rate = run_rate_val.toFixed(decimals);
	} else if(total_balls === 0){
		run_rate = (0).toFixed(decimals);
	} else if(balls < 0){
		run_rate = '-';
	}
	return run_rate;
}

/*Target*/
function fb_getTargetData(dataToProcess, inn){
	var ballsPerOver = parseInt(dataToProcess.setup.ballsPerOver, 10) || 6;

	/* DLS/VJD*/
	var fb_backendTargetRuns = fb_statVal(inn, 'TARGET_RUNS');
	var fb_backendNeedRuns = fb_statVal(inn, 'NEED_RUNS');
	var fb_backendNeedBalls = fb_statVal(inn, 'NEED_BALLS');
	if(fb_backendTargetRuns !== '' && fb_backendNeedRuns !== '' && fb_backendNeedBalls !== ''){
		return {
			remaningRuns: parseInt(fb_backendNeedRuns, 10) || 0,
			remaningBall: parseInt(fb_backendNeedBalls, 10) || 0,
			ballsPerOver: ballsPerOver
		};
	}

	var firstInn = fb_inningByNumber(dataToProcess, 1);
	var target = firstInn ? ((parseInt(ispl_teamScore(firstInn).runs,10) || 0) + 1) : 0;
	var currentRuns = parseInt(ispl_teamScore(inn).runs,10) || 0;
	var remaningRuns = target - currentRuns;
	var totalOversLimit = parseInt(dataToProcess.setup.oversPerInnings || dataToProcess.setup.totalOvers, 10) || 20;
	var totalMatchBalls = totalOversLimit * ballsPerOver;

	var oversStatParts = fb_safe(fb_statVal(inn, 'OVER' + inn.inningNumber), '0.0').split('.');
	var oversBowled = parseInt(oversStatParts[0], 10) || 0;
	var ballsBowled  = parseInt(oversStatParts[1], 10) || 0;
	var ballsBowledTotal = (oversBowled * ballsPerOver) + ballsBowled;

	var remaningBall = totalMatchBalls - ballsBowledTotal;

	return {
		remaningRuns: remaningRuns,
		remaningBall: remaningBall,
		ballsPerOver: ballsPerOver
	};
}

/* THIS OVER*/
function fb_thisOverFromEvents(dataToProcess, inn){
	var events = fb_arr(dataToProcess.eventFile && dataToProcess.eventFile.events);
	var inningEvents = events.filter(function(e){ return e.eventInningNumber == inn.inningNumber; });

	var overBalls = [];
	var totalRuns = 0;
	var wickets = 0;

	for(var i = inningEvents.length - 1; i >= 0; i--){
		var e = inningEvents[i];
		if(e.eventType == 'end_over'){ break; }
		if(e.eventType == 'CHANGE_BOWLER' || e.eventType == 'NEW_BATSMAN'){ continue; }
		if(e.doNotIncrementBall == 'YES'){ continue; }

		var label;
		if(e.eventType == 'LOG_WICKET'){
			label = 'W'; wickets++;
		} else if(e.eventType == 'WIDE'){
			label = 'wd' + ((e.eventExtraRuns > 1) ? (e.eventExtraRuns - 1) : '');
		} else if(e.eventType == 'NO_BALL' || e.eventType == 'NOBALL'){
			label = 'nb';
		} else if(e.eventType == 'BYE'){
			label = (e.eventExtraRuns || 0) + 'b';
		} else if(e.eventType == 'LEG_BYE' || e.eventType == 'LEGBYE'){
			label = (e.eventExtraRuns || 0) + 'lb';
		} else if(/^\d+$/.test(e.eventType)){
			label = e.eventType;
		} else {
			continue;
		}

		totalRuns += (e.eventRuns || 0) + (e.eventExtraRuns || 0);
		overBalls.unshift(label);
	}

	var runsText = '';
	if(overBalls.length){
		runsText = totalRuns + ' RUN' + (totalRuns == 1 ? '' : 'S') +
			(wickets ? (' & ' + wickets + ' WICKET' + (wickets == 1 ? '' : 'S')) : '');
	}
	return { balls: overBalls, runsText: runsText };
}

function fb_ballsSinceLastBoundary(oversCsv){
	if(!oversCsv){ return '-'; }
	var balls = oversCsv.split(',').map(function(b){ return (b+'').trim(); });
	var count = 0;
	for(var i = balls.length - 1; i >= 0; i--){
		var b = balls[i];
		if(/wd|nb/i.test(b)){ 
			continue; 
		}
		if(/^4$/.test(b) || /^6$/.test(b)){ 
			break; 
		}
		count++;
	}
	return count;
}

/* ---------- ISPL: DOUBLE TROUBLE / ISPL BALL helpers ---------- */
function fb_isplRows(inningObj, key){
	var raw = fb_statVal(inningObj, key);
	if(!raw){ return []; }
	return (raw + '').split('|').filter(function(s){ return s.trim() !== ''; }).map(function(s){ return s.split(','); });
}
function fb_bowlerNameById(inningObj, id){
	var name = '-';
	fb_arr(inningObj ? inningObj.bowlingCard : null).forEach(function(b){
		if(b && b.playerId == id){ name = fb_playerName(b.player); }
	});
	return name;
}

function renderIsplFruitBoard(dataToProcess){

	var $root = $('#fruit_captions_div');
	$root.empty();
	if(!dataToProcess || !dataToProcess.match || !dataToProcess.setup){ return; }

	var inn = fb_currentInning(dataToProcess);
	console.log('inningStats:', inn.inningStats);
	if(!inn){ return; }
	var setup = dataToProcess.setup;

	var firstInning = fb_inningByNumber(dataToProcess, 1);
	var secondInning = fb_inningByNumber(dataToProcess, 2);

	var firstInningsTeamName = firstInning ? fb_teamName(dataToProcess, firstInning.battingTeamId) : '';
	var secondInningsTeamName = secondInning ? fb_teamName(dataToProcess, secondInning.battingTeamId) : '';
	var battingTeamName = fb_teamName(dataToProcess, inn.battingTeamId);
	var bowlingTeamId = (inn.battingTeamId == setup.homeTeamId) ? setup.awayTeamId : setup.homeTeamId;
	var bowlingTeamName = fb_teamName(dataToProcess, bowlingTeamId);
	var oversStat = fb_statVal(inn, 'OVER' + inn.inningNumber);
	if(!oversStat){
		var _ov = fb_safe(inn.totalOvers, '0');
		var _bl = fb_safe(inn.totalBalls, '0');
		oversStat = _ov + '.' + _bl;
	}
	var isPowerplay = ispl_isPowerplayActive(inn, oversStat, parseInt(setup.ballsPerOver, 10) || 6);

	var oppInning = null;
	fb_arr(dataToProcess.match.inning).forEach(function(x){ if(x.battingTeamId == bowlingTeamId){ oppInning = x; } });

	/*TOSS*/
	function fb_tossWinnerTeamId(){
				/* Preferred: explicit toss winner team ID from setup */
			if(setup.tossWinningTeam !== undefined && setup.tossWinningTeam !== null && setup.tossWinningTeam !== ''){
				var directTossId = parseInt(setup.tossWinningTeam, 10);
				if(directTossId === parseInt(setup.homeTeamId, 10) || directTossId === parseInt(setup.awayTeamId, 10)){
					return directTossId;
				}
			}
				/* Fallback: legacy TOSS stat text parsing */
		 		var tossTextAny = fb_statVal(fb_inningByNumber(dataToProcess,1), 'TOSS') || fb_statVal(inn,'TOSS');
		 		if(!tossTextAny){ return inn.battingTeamId; }
		 		var t = (tossTextAny + '').toUpperCase();
		 		var homeName = ((setup.homeTeam && (setup.homeTeam.teamName1 || setup.homeTeam.teamName4)) + '').toUpperCase();
		 		var awayName = ((setup.awayTeam && (setup.awayTeam.teamName1 || setup.awayTeam.teamName4)) + '').toUpperCase();
		 		if(homeName && t.indexOf(homeName) !== -1){ return setup.homeTeamId; }
		 		if(awayName && t.indexOf(awayName) !== -1){ return setup.awayTeamId; }
		 		return inn.battingTeamId;
		 	}	
	var tossWinnerTeamId = fb_tossWinnerTeamId();

	/* ==========================================================
	   FIXED BATTING SLOTS
	   ========================================================== */

	var battingSlotKey =  'FRUIT_BATTING_SLOTS_' + inn.inningNumber + '_' + inn.battingTeamId;
	if (!window.FRUIT_BATTING_SLOTS) {
	    window.FRUIT_BATTING_SLOTS = {};
	}
	if (!window.FRUIT_BATTING_SLOTS[battingSlotKey]) {
	    window.FRUIT_BATTING_SLOTS[battingSlotKey] = {
	        slot1: null,
	        slot2: null
	    };
	}
	var battingSlots = window.FRUIT_BATTING_SLOTS[battingSlotKey];
	function fb_findBattingPlayer(playerId) {
	    var found = null;
	    fb_arr(inn.battingCard).forEach(function(b) {
	        if (b && b.playerId !== undefined && b.playerId !== null && b.playerId == playerId) {
	            found = b;
	        }
	    });
	    return found;
	}
	function fb_getAllBattingPlayers() {
	    var players = [];
	    fb_arr(inn.battingCard).forEach(function(b) {
	        if (b && b.playerId !== undefined && b.playerId !== null
	        ) {
	            players.push(b);
	        }
	    });
	    return players;
	}


	/* ----------------------------------------------------------
	 INITIALISE THE TWO SLOTS
	  ----------------------------------------------------------*/
	if (battingSlots.slot1 === null || battingSlots.slot2 === null
	) {
	    var initialBatsmen = [];
	    fb_arr(inn.battingCard).forEach(function(b) {
	        if (b && b.status == 'NOT OUT' && b.playerId !== undefined && b.playerId !== null
	        ) {
	            initialBatsmen.push(b);
	        }
	    });

	    if (battingSlots.slot1 === null && initialBatsmen.length > 0) {
	        battingSlots.slot1 = initialBatsmen[0].playerId;
	    }
	    if (battingSlots.slot2 === null &&  initialBatsmen.length > 1) {
	        battingSlots.slot2 = initialBatsmen[1].playerId;
	    }
	}
	
	var allBattingPlayers = fb_getAllBattingPlayers();
	var newBatsman = null;
	allBattingPlayers.forEach(function(b) {
	    if (newBatsman !== null) {
	        return;
	    }
	    if (b.status != 'NOT OUT') {
	        return;
	    }
	    if (b.playerId == battingSlots.slot1 || b.playerId == battingSlots.slot2) {
	        return;
	    }
	    newBatsman = b;
	});

	/* ----------------------------------------------------------
	 * SYNCHRONISE THE TWO CURRENT BATTING SLOTS
	 * ---------------------------------------------------------- */

	var currentBatsmen = [];

	fb_arr(inn.battingCard).forEach(function(b) {
	    if (!b) {
	        return;
	    }
	    if (b.status == 'NOT OUT' && b.playerId !== undefined && b.playerId !== null) {
	        currentBatsmen.push(b);
	    }
	});
	var slot1Player = fb_findBattingPlayer(battingSlots.slot1);
	var slot2Player = fb_findBattingPlayer(battingSlots.slot2);

	var slot1Valid = slot1Player && slot1Player.status == 'NOT OUT';
	var slot2Valid = slot2Player && slot2Player.status == 'NOT OUT';

	if (!slot1Valid && currentBatsmen.length > 0) {
	    for (var i = 0; i < currentBatsmen.length; i++) {
	        if (!slot2Valid || currentBatsmen[i].playerId != battingSlots.slot2) {
	            battingSlots.slot1 = currentBatsmen[i].playerId;
	            break;
	        }
	    }
	}
	slot1Player = fb_findBattingPlayer(battingSlots.slot1);
	slot2Player = fb_findBattingPlayer(battingSlots.slot2);

	slot1Valid = slot1Player && slot1Player.status == 'NOT OUT';
	slot2Valid = slot2Player && slot2Player.status == 'NOT OUT';

	if (!slot2Valid && currentBatsmen.length > 0) {
	    for (var j = 0; j < currentBatsmen.length; j++) {
	        if (!slot1Valid || currentBatsmen[j].playerId != battingSlots.slot1) {
	            battingSlots.slot2 = currentBatsmen[j].playerId;
	            break;
	        }
	    }
	}
	function batsmanRow(slot, dotsKey) {
	    var playerId = (slot === 0)  ? battingSlots.slot1 : battingSlots.slot2;
	    var bc = fb_findBattingPlayer(playerId);
	    if (!bc) {
	        return {
	            active: false, out: false, name: '-', strike: false, runs: '0', balls: '0', fs: '0/0', sr: '-', dots: '-', pship: '0(0)'
	        };
	    }

	    /*DOTS*/
	    var dots = fb_statVal(inn, dotsKey);
	    if (dots) {
	        dots = dots.split(',')[0];
	    } else {
	        dots = '0';
	    }

		/* ---------- PARTNERSHIP ---------- */
		var pShip = '0(0)';
		if (fb_arr(inn.partnerships).length > 0) {
		    var last =  inn.partnerships[ inn.partnerships.length - 1];
		    /* First batter*/
		    if (String(bc.playerId) === String(last.firstBatterNo)) {
		        pShip = fb_safe(last.firstBatterRuns, '0') + '(' + fb_safe(last.firstBatterBalls, '0') + ')';
		    }
		    /*Second batter*/
		    else if (String(bc.playerId) === String(last.secondBatterNo)) {
		        pShip = fb_safe(last.secondBatterRuns, '0') + '(' + fb_safe(last.secondBatterBalls, '0') + ')';
		    }
		}
		return {
		        active: true,
		        name: fb_safe(bc.player && fb_playerName(bc.player), '-'),
		        /** BAT*/
		        strike: (bc.status == 'NOT OUT' && bc.onStrike == 'YES'),
		        out: (bc.status == 'OUT'),
		        runs: fb_safe(bc.runs, '0'),
		        balls: fb_safe(bc.balls, '0'),
		        fs: fb_safe(bc.fours, '0') +  '/' +  fb_safe(bc.sixes, '0'),
		        sr: (bc.strikeRate == 0 ||  bc.strikeRate == undefined) ? '-' : bc.strikeRate,
		        dots: fb_safe(dots, '0'),
		        pship: pShip
		    };
	}

	var bat1 = batsmanRow(0, 'BATSMAN1DOTS');
	var bat2 = batsmanRow(1, 'BATSMAN2DOTS');
	/* ---------- bowlers (current / previous) ---------- */
	function bowlerRow(kind){
		var boc = null;
		fb_arr(inn.bowlingCard).forEach(function(b){ if(b.status == kind){ boc = b; } });
		if(boc){
			return {
				active:true,
				name: fb_safe(boc.player && fb_playerName(boc.player),'-'),
				current: (kind=='CURRENTBOWLER'),
				fig: fb_safe(boc.wickets,'0') + '-' + fb_safe(boc.runs,'0'),
				overs: fb_safe(boc.overs,'0') + '.' + fb_safe(boc.balls,'0'),
				dots: fb_safe(boc.dots,'0'),
				econ: (boc.economyRate == 0 || boc.economyRate == undefined) ? '-' : boc.economyRate
			};
		}
		var key = (kind == 'CURRENTBOWLER') ? 'OTHER_BOWLER' : 'PREVIOUS_BOWLER';
		var raw = fb_statVal(inn, key);
		if(raw){
			var p = raw.split(',');
			if(p[0] !== ''){
				return { active:true, name: fb_safe(p[0],'-'), current:false, fig: fb_safe(p[1]), overs: fb_safe(p[4]), dots: fb_safe(p[2]), econ: (p[3]==0?'-':fb_safe(p[3])) };
			}
		}
		return { active:false, name:'-', current:false, fig:'-', overs:'-', dots:'-', econ:'-' };
	}
	var bowl1 = bowlerRow('CURRENTBOWLER');
	var bowl2 = bowlerRow('LASTBOWLER');

	/* ---------- last wicket ---------- */
	var lastWicketHtml = '';
	if(fb_arr(inn.fallsOfWickets).length > 0){
		var lastFow = inn.fallsOfWickets[inn.fallsOfWickets.length-1];
		var outBc = null;
		fb_arr(inn.battingCard).forEach(function(b){ if(b.playerId == lastFow.fowPlayerID){ outBc = b; } });
		if(outBc){
			lastWicketHtml = fb_safe(outBc.player && fb_playerName(outBc.player),'-') + ' &nbsp; ' + fb_formatHowOut(dataToProcess, outBc) + ' &nbsp; <b>' + 
			    fb_safe(outBc.runs,'0') +  '</b> <span class="fb-lw-balls">(' +  fb_safe(outBc.balls,'0') +  ')</span>';
		}
	}

	/* ---------- partnership / CRR / score ---------- */
	var lastPship = fb_arr(inn.partnerships).length ? inn.partnerships[inn.partnerships.length-1] : null;

	/* ---------- extras ---------- */
	var extrasCells = [
		{ lab:'WD:', val: fb_safe(inn.totalWides,'0') },
		{ lab:'NB:', val: fb_safe(inn.totalNoBalls,'0') },
		{ lab:'B:',  val: fb_safe(inn.totalByes,'0') },
		{ lab:'LB:', val: fb_safe(inn.totalLegByes,'0') }
	];
	if(inn.totalPenalties){ extrasCells.push({ lab:'PEN:', val: fb_safe(inn.totalPenalties,'0') }); }

	/* ---------- this over ---------- */
	var thisOverLabel = 'THIS OVER';
	fb_arr(inn.bowlingCard).forEach(function(b){ if(b.status == 'LASTBOWLER'){ thisOverLabel = 'LAST OVER'; } });
	var runsThisOver = fb_statVal(inn, 'ThisOver');
	/* last ball speed  */
	var lastBallSpeed = fb_statVal(inn, 'SPEED');
	var speedBadgeHtml = lastBallSpeed ? ('<span class="fb-lastball-speed"><i class="fas fa-tachometer-alt"></i>' + fb_esc(lastBallSpeed) + '</span>') : '';
	var ballsRaw = fb_statVal(inn, 'OVER');
	var ballCount = ballsRaw ? ballsRaw.split(',').filter(function(b){
	        return (b + '').trim() !== '';
	    }).length : 0;
	var ballChipClass = 'fb-events-normal';
	if (ballCount > 8 && ballCount <= 10) {
	    ballChipClass = 'fb-events-small';
	}
	else if (ballCount > 10 && ballCount <= 12) {
	    ballChipClass = 'fb-events-smaller';
	}
	else if (ballCount > 12) {
	    ballChipClass = 'fb-events-tiny';
	}
	var ballChips = ballsRaw ? ballsRaw.split(',').map(fb_ballChip).join('') : '';
	var lastBoundaryBalls = fb_statVal(inn,'BOUNDARY');

	/* ---------- ISPL: DOUBLE TROUBLE + ISPL BALL ---------- */
	var isplInnings = (inn.inningNumber == 1) ? [firstInning] : [firstInning, secondInning];
	var dtRowsHtml = '', ibRowsHtml = '';
	isplInnings.forEach(function(ii){
		if(!ii){ return; }
		/* DOUBLE_TROUBLE row = bowlerId,over,runs,wickets,dots,+/-,target,bonus,balls */
		fb_isplRows(ii, 'DOUBLE_TROUBLE').filter(function(r){
			return r.length >= 9 && Number(r[6]) > 0;  
		}).forEach(function(r){
			var ovRuns = Number(r[2]), crTarget = Number(r[6]);
			var bonusTxt = (ovRuns >= crTarget) ? ('+' + ovRuns) : (Number(r[8]) >= 6 ? ('-' + Math.floor(ovRuns / 2)) : '-');
			dtRowsHtml += '<tr><td>' + fb_esc(fb_bowlerNameById(ii, r[0])) + '</td><td>' + fb_esc(r[6]) + '</td><td>' + fb_esc(r[2]) + '</td><td>' + fb_esc(bonusTxt) + '</td></tr>';
		});
		/* ISPL_BALL row = bowlerId,over,runs,wickets,dots,balls */
		fb_isplRows(ii, 'ISPL_BALL').forEach(function(r){
			ibRowsHtml += '<tr><td>' + fb_esc(fb_bowlerNameById(ii, r[0])) + '</td><td>' + fb_esc(r[2]) + '</td><td>' + fb_esc(r[3]) + '</td><td>' + fb_esc(r[4]) + '</td></tr>';
		});
	});
	var isplNoneRow = '<tr><td colspan="4" class="fb-ispl-none">NOT BOWLED YET</td></tr>';
	var contextHtml = '<div class="fb-context fb-ispl-context">' +
		'<div class="fb-ph-title">DOUBLE TROUBLE</div>' +
		'<table class="fb-ispl-table"><tr><th>BOWLER</th><th>CR</th><th>FIGURES</th><th>BONUS RUNS</th></tr>' + (dtRowsHtml || isplNoneRow) + '</table>' +
		'<div class="fb-ph-title">ISPL BALL</div>' +
		'<table class="fb-ispl-table"><tr><th>BOWLER</th><th>RUNS</th><th>WKTS</th><th>DOTS</th></tr>' + (ibRowsHtml || isplNoneRow) + '</table>' +
	'</div>';
	
	var recentSummary = fb_safe(fb_statVal(inn, 'LAST_30_BALLS'), '');
	var bottomRightHtml = '<div class="fb-bpanel' + (inn.inningNumber == 1 ? ' fb-projected-panel' : '') + '">';

	/* LAST 30 BALLS HEADER */
	if(recentSummary){ 
		bottomRightHtml += '<div class="fb-bpanel-title">' + fb_esc(recentSummary).toUpperCase() + '</div>';
	}

	/* PROJECTED SCORE ROWS */
	if(inn.inningNumber == 1){
	    var psRaw = fb_statVal(inn, 'PS');
	    var projRows = [];
	    if(psRaw){
	        var arr = psRaw.split(',');
	        for(var i = 0;  i + 1 < arr.length && projRows.length < 3; i += 2){
	            projRows.push({ 
					score: arr[i], rate: arr[i + 1]
	            });
	        }
	    }
		bottomRightHtml += '<div class="fb-projected-heading">PROJECTED SCORE</div>';
	    bottomRightHtml += '<div class="fb-projected-rows">';
	    for(var p = 0; p < 3; p++){
	        if(projRows[p]){
	            bottomRightHtml += '<div class="fb-projected-row">' + '<div class="fb-rate">' + '@' + fb_esc(projRows[p].score) + ' RPO' + '</div>' +
	                    '<div class="fb-projval">' + fb_esc(projRows[p].rate) + '</div>' + '</div>';
	        } else {
	            bottomRightHtml += '<div class="fb-projected-row">' + '<div class="fb-rate">@- RPO</div>' + '<div class="fb-projval">-</div>' + '</div>';
	        }
	    }
	    bottomRightHtml += '</div>';
	   } else {
	    var equation = fb_safe(fb_statVal(inn, 'EQUATION'),''
	    );
		if(equation){
		    var equationText = equation.toUpperCase().trim();
		    /*MATCH RESULT*/
			   /* SUPER OVER TIED */
			   var superOverTieMatch = equationText.match(/^SUPER\s+OVER\s+TIED\s*-\s*(.+)$/i);
			   if(superOverTieMatch){
			       var superOverMessage = superOverTieMatch[1].trim();
			       bottomRightHtml += '<div class="fb-equation-panel fb-superover-tied-panel">' + '<div class="fb-superover-tied-title">' + 'SUPER OVER TIED' +  '</div>' +
			               '<div class="fb-superover-tied-message">' + fb_esc(superOverMessage) + '</div>' + '</div>';
			   } else {
			   /*MATCH TIED*/
			   var tieMatch = equationText.match(/^MATCH\s+TIED\s*-\s*WINNER\s+WILL\s+BE\s+DECIDED\s+BY\s+SUPER\s+OVER$/i);
			   if(tieMatch){
			       bottomRightHtml += '<div class="fb-equation-panel fb-tie-panel">' + '<div class="fb-tie-title">' + 'MATCH TIED' + '</div>' +
													 '<div class="fb-tie-message">' + 'WINNER WILL BE DECIDED' + '</div>' +
			              							 '<div class="fb-tie-box">' + 'BY SUPER OVER' + '</div>' + '</div>';
				 } else {
				    var resultMatch = equationText.match( /^(.+?)\s+WIN\s+BY\s+(\d+)\s+(RUNS?|WICKETS?)$/i);
		    if(resultMatch){
		        var resultTeam = resultMatch[1].trim();
		        var resultNumber = resultMatch[2].trim();
		        var resultType = resultMatch[3].trim();
		        bottomRightHtml += '<div class="fb-equation-panel fb-result-panel">' + '<div class="fb-result-team">' + fb_esc(resultTeam) + '</div>' +
											 '<div class="fb-result-winby">' + 'WIN BY' + '</div>' +  '<div class="fb-result-box">' + '<span class="fb-result-number">' + fb_esc(resultNumber) + '</span>' +
		                   					 '<span class="fb-result-type">' + fb_esc(resultType) + '</span>' + '</div>' + '</div>';
				 } else {
		        /* ======================================================
		           NORMAL CHASE EQUATION
		           ====================================================== */
				   var equationMatch = equationText.match( /^(.+?)\s+NEED\s+(\d+)\s+RUNS?\s+TO\s+WIN\s+FROM\s+(\d+)\s+BALLS?(?:\s*(\(DLS\)))?$/i);
		        if(equationMatch){
		            var equationTeam = equationMatch[1].trim();
		            var equationRuns = equationMatch[2].trim();
		            var equationBalls = equationMatch[3].trim();
					var runsText = equationRuns === '1' ? 'RUN' : 'RUNS';
					var ballsText = equationBalls === '1' ? 'BALL' : 'BALLS';
		            var equationDls = equationMatch[4] ? equationMatch[4].trim() : '';
	            /* DLS/VJD */
				
	            var fb_backendDlsType = fb_statVal(inn, 'DLS_TYPE');
	            if(fb_backendDlsType !== ''){
	                equationDls = '(' + fb_backendDlsType + ')';
	            }
		            bottomRightHtml += '<div class="fb-equation-panel">' + '<div class="fb-equation-team">' + fb_esc(equationTeam) + '</div>' + '<div class="fb-equation-runs">' +
							'<span class="fb-equation-small">NEED</span>' +'<span class="fb-equation-number">' + fb_esc(equationRuns) +'</span>' +
							'<span class="fb-equation-small">' + runsText +'</span>'+ '</div>' + '<div class="fb-equation-balls">' +
		                    '<span class="fb-equation-small">FROM</span>' + '<span class="fb-equation-number">' + fb_esc(equationBalls) + '</span>' +
							'<span class="fb-equation-small">' + ballsText + (equationDls ? ' ' + fb_esc(equationDls) : '') +'</span>' + '</div>' +
		                '</div>';

		        } else {
		            bottomRightHtml += '<div class="fb-equation-panel">' +  '<div class="fb-equation-fallback">' + fb_esc(equationText) + '</div>' + '</div>';
		        	}
				}
		    }
		}
		} else {
		    bottomRightHtml += '<div class="fb-equation-panel">' +  '<div class="fb-equation-fallback">-</div>' + '</div>';
		}
	}
	bottomRightHtml += '</div>';

	/* ---------- stage stats (fours/sixes/at this stage/dots/reviews) ---------- */
	var firstInningsScoreLabel = firstInning ? firstInningsTeamName + ' (' + ispl_teamScore(firstInning).runs + '-' + ispl_teamScore(firstInning).wkts + ')' : '';
	var secondInningsScoreLabel = secondInning ? secondInningsTeamName + ' (' + ispl_teamScore(secondInning).runs + '-' + ispl_teamScore(secondInning).wkts + ')' : '';

	/* ---------- squad panel: full batting scorecard + full bowling scorecard ---------- */
	var battingSquad = (inn.battingTeamId == setup.homeTeamId) ? fb_arr(setup.homeSquad).slice() : fb_arr(setup.awaySquad).slice();
	var bowlingSquad = (inn.battingTeamId == setup.homeTeamId) ? fb_arr(setup.awaySquad).slice() : fb_arr(setup.homeSquad).slice();
	var battingSubstitutes = (inn.battingTeamId == setup.homeTeamId) ? fb_arr(setup.homeSubstitutes) : fb_arr(setup.awaySubstitutes);
	var bowlingSubstitutes = (inn.battingTeamId == setup.homeTeamId) ? fb_arr(setup.awaySubstitutes) : fb_arr(setup.homeSubstitutes);
			
		battingSubstitutes.forEach(function(p){
		    if (!p || p.playerId === undefined || p.playerId === null) {
		        return;
		    }
		    var impactStatus = '';
		    if (inn.stats && inn.stats['IMPACT_STATUS_' + p.playerId]) {
		        impactStatus = inn.stats['IMPACT_STATUS_' + p.playerId];
		    }
		    if (impactStatus == 'IMP_IN') {
		        var alreadyExists = false;
		        battingSquad.forEach(function(existingPlayer){
		            if (existingPlayer && existingPlayer.playerId == p.playerId) {
		                alreadyExists = true;
		            }
		        });
		        if (!alreadyExists) {
		            battingSquad.push(p);
		        }
		    }
		});
			/*Impact-IN*/
			bowlingSubstitutes.forEach(function(p){
			    if (!p || p.playerId === undefined || p.playerId === null) {
			        return;
			    }
			    var impactStatus = '';
			    if (inn.stats && inn.stats['IMPACT_STATUS_' + p.playerId]) {
			        impactStatus = inn.stats['IMPACT_STATUS_' + p.playerId];
			    }
			    if (impactStatus == 'IMP_IN') {
			        var alreadyExists = false;
			        bowlingSquad.forEach(function(existingPlayer){
			            if (existingPlayer && existingPlayer.playerId == p.playerId) {
			                alreadyExists = true;
			            }
			        });
			        if (!alreadyExists) {
			            bowlingSquad.push(p);
			        }
			    }
			});
			
			/* ==========================================================
			   SORT BATTING SQUAD BY ACTUAL BATTING ORDER
			   ========================================================== */

			var battingOrderMap = {};
			fb_arr(inn.battingCard).forEach(function(bc, index) {
			    if (!bc || bc.playerId === undefined || bc.playerId === null) {
			        return;
			    }
			    var position = parseInt(bc.batterPosition, 10);
			    if (isNaN(position) || position <= 0) {
			        position = index + 1;
			    }
			    battingOrderMap[bc.playerId] = position;
			});
			battingSquad.sort(function(a, b) {
			    var aPosition = battingOrderMap[a.playerId];
			    var bPosition = battingOrderMap[b.playerId];
			    /* Both players have batted */
			    if (aPosition !== undefined && bPosition !== undefined) {
			        return aPosition - bPosition;
			    }
			    /* Player who has batted comes first */
			    if (aPosition !== undefined) {
			        return -1;
			    }
			    /* Player who has not batted comes later */
			    if (bPosition !== undefined) {
			        return 1;
			    }
			    /* Neither has batted */
			    return 0;
			});
			
			var battingCardHtml = '';

			var sortedBattingCard = fb_arr(inn.battingCard).slice();

			sortedBattingCard.sort(function(a, b) {

			    var aPosition = parseInt(a.batterPosition, 10);
			    var bPosition = parseInt(b.batterPosition, 10);

			    if (isNaN(aPosition) || aPosition <= 0) {
			        aPosition = 999;
			    }

			    if (isNaN(bPosition) || bPosition <= 0) {
			        bPosition = 999;
			    }

			    return aPosition - bPosition;
			});

			sortedBattingCard.forEach(function(bc, index) {
			    if (!bc) {
			        return;
			    }
			    var uiStatus = '';
			    if (inn.stats && inn.stats['BATSMAN_UI_STATUS_' + bc.playerId]) {
					uiStatus = inn.stats['BATSMAN_UI_STATUS_' + bc.playerId];
			    }
			    var isOut = (bc.status == 'OUT');

			    var isOnStrike = (bc.status == 'NOT OUT' && bc.onStrike == 'YES');
			    var isNonStrike = (bc.status == 'NOT OUT' && bc.onStrike != 'YES');
			    var isRetiredHurt = (uiStatus == 'RETIRED HURT');
			    var isConcussed = (uiStatus == 'CONCUSSED');
				var hasBatted = (bc.status == 'NOT OUT') ||  (bc.status == 'OUT') || isRetiredHurt || isConcussed;
				
			    /* ---------- dismissal / status ---------- */
			    var dismissalText = '';
			    if (isOut) {
			        dismissalText = fb_formatHowOut(dataToProcess, bc);
			        if (!dismissalText) {
			            dismissalText = uiStatus || 'OUT';
			        }
			    }
			    var statusLine = '';
			    if (isOut) {
			        statusLine = '<span class="fb-p-dismiss">' + fb_esc(dismissalText) + '</span>';
			    } else if (isRetiredHurt) {
			        statusLine = '<span class="fb-p-dismiss">' + 'RETIRED HURT' + '</span>';
			    } else if (isConcussed) {
			        statusLine =  '<span class="fb-p-dismiss">' + 'CONCUSSED' + '</span>';
			    } else if (isOnStrike || isNonStrike) {
			        statusLine = '<span class="fb-p-dismiss">' + 'NOT OUT' + '</span>';
			    } else {
			        statusLine = '<span class="fb-p-dismiss"></span>';
			    }
				
			    /* ---------- Impact Player ---------- */
			    var impactStatus = '';
			    if (inn.stats && inn.stats['IMPACT_STATUS_' + bc.playerId]
			    ) {
			        impactStatus = inn.stats['IMPACT_STATUS_' + bc.playerId];
			    }
			    var impactTag = '';
			    if (impactStatus == 'IMP_IN') {
			        impactTag = '<span class="fb-impact-tag fb-impact-in">' + 'IMP' + '</span>';
			    } else if (impactStatus == 'IMP_OUT') {
			        impactTag = '<span class="fb-impact-tag fb-impact-out">' + 'SUB' + '</span>';
			    }
				
			    /* ---------- Runs / Balls ---------- */
				var rb = hasBatted ? (fb_safe(bc.runs, '0') + '&nbsp;&nbsp;(' + fb_safe(bc.balls, '0') +')' ) : '-';
			    /* ---------- Build batting row ---------- */
			    battingCardHtml += '<div class="fb-side-player' + ((isOnStrike || isNonStrike) ? ' fb-current' : '') + (isOut ? ' fb-out-row' : '') + '">' +
			            '<span class="fb-p-block">' + 				'<span class="fb-p-name">' +
						    '<span class="fb-p-player-name">' 
								+ fb_esc(fb_playerName(bc.player)) + '</span>' + impactTag + statusLine +
							'</span>' + 
						'</span>' +
			            '<span class="fb-runs-balls">' + rb + '</span>' + '</div>';
			});
			
	/* ==========================================================
	   FIXED BOWLING ORDER
	   ========================================================== */

	if (!window.FRUIT_BOWLING_ORDER) {
	    window.FRUIT_BOWLING_ORDER = {};
	}
	var bowlingOrderKey = 'FRUIT_BOWLING_ORDER_' + bowlingTeamId;
	if (!window.FRUIT_BOWLING_ORDER[bowlingOrderKey]) {
	    window.FRUIT_BOWLING_ORDER[bowlingOrderKey] = {
	        order: [],
	        positions: {}
	    };
	}
	var bowlingOrder = window.FRUIT_BOWLING_ORDER[bowlingOrderKey];

	/*
	 * ----------------------------------------------------------
	 * REGISTER BOWLERS IN THE ORDER THEY FIRST APPEAR
	 * ----------------------------------------------------------
	 */
	fb_arr(inn.bowlingCard).forEach(function(boc) {
	    if (!boc || boc.playerId === undefined || boc.playerId === null) {
	        return;
	    }
	    var playerId = String(boc.playerId);
	    if (bowlingOrder.positions[playerId] !== undefined) {
	        return;
	    }
	    bowlingOrder.positions[playerId] =  bowlingOrder.order.length;
	    bowlingOrder.order.push(playerId);
	});
	bowlingSquad.sort(function(a, b) {
	    if (!a || !b) {
	        return 0;
	    }
	    var aId = String(a.playerId);
	    var bId = String(b.playerId);
	    var aPosition = bowlingOrder.positions[aId];
	    var bPosition = bowlingOrder.positions[bId];

	    if (aPosition !== undefined && bPosition !== undefined) {
	        return aPosition - bPosition;
	    }

	    if (aPosition !== undefined) {
	        return -1;
	    }
	    if (bPosition !== undefined) {
	        return 1;
	    }
	    return 0;
	});

	var bowlingCardHtml = '';
	fb_arr(inn.bowlingCard).forEach(function(boc) {
	    if (!boc) {
	        return;
	    }

	    /* ---------- Impact Player ---------- */
	    var impactStatus = '';
	    if (inn.stats && inn.stats['IMPACT_STATUS_' + boc.playerId]) {
	        impactStatus = inn.stats['IMPACT_STATUS_' + boc.playerId];
	    }
	    var impactTag = '';
	    if (impactStatus == 'IMP_IN') {
	        impactTag = '<span class="fb-impact-tag fb-impact-in">' + 'IMP' + '</span>';
	    } else if (impactStatus == 'IMP_OUT') {
	        impactTag = '<span class="fb-impact-tag fb-impact-out">' + 'SUB' + '</span>';
	    }
	    /* ---------- Current Bowler ---------- */
	    var isCurrent = (boc.status == 'CURRENTBOWLER');
		
	    /* ---------- Build bowling row ---------- */
	    bowlingCardHtml += '<div class="fb-side-sub' + (isCurrent ? ' fb-current-bowler' : '') + '">' + 
					'<span class="fb-bowl-name ' + 
					    (fb_playerName(boc.player).length > 8 ? 'fb-name-long' : 'fb-name-normal') + '">' + 
					    fb_esc(fb_playerName(boc.player)) + ' ' + impactTag + 
					'</span>' +
					'<span class="fb-bowl-fig">' + fb_safe(boc.wickets, '0') + '-' + fb_safe(boc.runs, '0') + '</span>' +
					'<span class="fb-bowl-ovr">' + fb_safe(boc.overs, '0') + '.' + fb_safe(boc.balls, '0') + '</span>' + 
					'<span class="fb-bowl-dots">' + fb_safe(boc.dots, '0') + '</span>' +
	            '<span class="fb-bowl-econ">' + (boc.economyRate == 0 ||  boc.economyRate == undefined ? '-'  : boc.economyRate) +
	            '</span>' + '</div>';
	});

	/* ---------- fall of wickets ---------- */
	var fowCells = '';
	for(var w=1; w<=10; w++){
		if(inn.fallsOfWickets && inn.fallsOfWickets[w-1]){
			fowCells += '<div class="fb-fow-cell">' + fb_safe(inn.fallsOfWickets[w-1].fowRuns,'-') + '</div>';
		} else {
			fowCells += '<div class="fb-fow-cell">-</div>';
		}
	}

	/* ASSEMBLE*/
	var html = '';
	html += '<div id="fruit_board" class="fb-ispl-board">';
	var clientLogoFile = $('#client_logo_file').val();
	html += '<div class="fb-header">';
	html += '  <div class="fb-logo" style="display:flex;align-items:center;gap:10px;"><img class="fb-logo-image" style="height:46px;width:auto;max-width:54px;object-fit:contain;display:block;" src="resources/Images/doad_logo_header.png" alt="Design on a Dime"> Design on a Dime</div>';
	html += '  <div class="fb-title">';
	html += '    <div class="fb-tourney">' + fb_esc(setup.tournament).toUpperCase() + '</div>';
	html += '    <div class="fb-match">' + fb_esc(setup.matchIdent).toUpperCase() + ' : ' + fb_esc(setup.homeTeam && setup.homeTeam.teamName4).toUpperCase() 
	+ ' vs ' + fb_esc(setup.awayTeam && setup.awayTeam.teamName4).toUpperCase() + '</div>';
	html += '  </div>';
	if(clientLogoFile){
		html += '  <div class="fb-client-logo"><img class="fb-client-logo-image" src="resources/Images/' + clientLogoFile + '" alt="Client Logo"></div>';
	}
	html += '</div>';
	html += '<div class="fb-grid">';
	/* --- batting table (shared header, 2 rows) --- */
	html += '<div class="fb-battable"><table>' +
	    '<tr class="fb-tbl-head">' +  '<td class="fb-player-head">BATTER</td>' + '<td>R/B</td>' +
	        '<td>4s/6s</td>' + '<td>S/R</td>' + '<td>P\'SHIP</td>' +
	    '</tr>' +
		'<tr class="' + (!bat1.active ? 'fb-row-empty' : (bat1.out ? 'fb-row-out' : '')) +'">' +
		    '<td class="fb-tbl-name fb-player-cell">' + '<span class="fb-tbl-player-name">' + bat1.name + '</span>' +
		        (bat1.strike ? '<img class="fb-striker-bat" src="resources/Images/BAT.png" alt="Striker">' : '') +
		    '</td>' +
		    /* RUNS / BALLS */
			'<td class="fb-tbl-rb ' + fb_rbClass(bat1.runs, bat1.balls) + '">' +
			    '<b class="fb-tbl-runs">' + bat1.runs + '</b>' +
			    '<small>' + bat1.balls + '</small>' +
			'</td>' +
			/* 4s / 6s */
			'<td class="fb-bat-4s6s">' +  bat1.fs + '</td>' +
		    /* STRIKE RATE */
			'<td class="fb-tbl-sr">' +  bat1.sr + '</td>'+
		    /* PARTNERSHIP */
			'<td class="fb-tbl-pship">' +  bat1.pship + '</td>'+
		'</tr>' +
		'<tr class="' +  (!bat2.active ? 'fb-row-empty' : (bat2.out ? 'fb-row-out' : '')) +'">' +
		    /* PLAYER */
		    '<td class="fb-tbl-name fb-player-cell">' + '<span class="fb-tbl-player-name">' + bat2.name + '</span>' +
		        (bat2.strike ? '<img class="fb-striker-bat" src="resources/Images/BAT.png" alt="Striker">'  : '') +
		    '</td>' +
		    /* RUNS / BALLS */
			'<td class="fb-tbl-rb ' + fb_rbClass(bat2.runs, bat2.balls) + '">' +
			    '<b class="fb-tbl-runs">' + bat2.runs + '</b>' +
			    '<small>' + bat2.balls + '</small>' +
			'</td>' +
		    /* 4s / 6s */
			'<td class="fb-bat-4s6s">' + bat2.fs +'</td>' +
		    /* STRIKE RATE */
			'<td class="fb-tbl-sr">' +  bat2.sr + '</td>'+
		    /* PARTNERSHIP */
			'<td class="fb-tbl-pship">' + bat2.pship + '</td>'+
		'</tr>' +
	    '</table></div>';
		
		var isplBpo = parseInt(setup.ballsPerOver, 10) || 6;
		var isplBalls = ispl_overToBalls(oversStat, isplBpo);
		var isplCrr = (isplBalls && isplBalls > 0)
			? fb_generateRunRate(parseInt(ispl_teamScore(inn).runs, 10) || 0, 0, isplBalls, 2, isplBpo)
			: fb_safe(inn.runRate, '-');

	/* --- CRR / P'SHIP stacked column --- */
	if(inn.inningNumber == 2){
		var targetData = fb_getTargetData(dataToProcess, inn);
		var rrr = (targetData.remaningRuns <= 0) ? '-' : fb_generateRunRate(targetData.remaningRuns, 0, targetData.remaningBall, 2, targetData.ballsPerOver);
		html += '<div class="fb-crr fb-crr-split">' +
			'<div class="fb-crr-half"><span class="fb-crr-lab">CRR: </span><span class="fb-crr-val">' + isplCrr + '</span></div>' +
			'<div class="fb-crr-half"><span class="fb-crr-lab">RRR: </span><span class="fb-crr-val">' + rrr + '</span></div>' +
			'</div>';
	} else {
		html += '<div class="fb-crr">CRR&nbsp;:&nbsp;' + isplCrr + '</div>';
	}
	/* --- P'SHIP column --- */
	html += '<div class="fb-pship"><span class="fb-label">P\'SHIP: </span><span class="fb-val">' + (lastPship?fb_safe(lastPship.totalRuns,'0'):'-') + '</span><span class="fb-val-sub">' + (lastPship?fb_safe(lastPship.totalBalls,'0'):'0') + '</span></div>';

	/* --- score box (spans both rows) --- */
	/* DLS/VJD: revised-overs badge*/
	var fb_revisedOversBadge = '';
	var fb_revisedOversVal = fb_statVal(inn, 'REVISED_OVERS');
	if(fb_revisedOversVal !== ''){
		fb_revisedOversBadge = '<span class="fb-overs"><span class="fb-overs-lab">REVISED OVERS -</span> <span class="fb-overs-val">' + fb_esc(fb_revisedOversVal) + '</span></span>';
	}
	html += '<div class="fb-score">' + (isPowerplay?'<span class="fb-pp-badge" style="min-width:0 !important;width:30px !important;height:30px !important;padding:0 !important;letter-spacing:0 !important;font-size:18px !important;">P</span>':'') +
		'<span class="fb-team">' + fb_esc(battingTeamName).toUpperCase() + '</span>' +
		'<span class="fb-runs">' + ispl_teamScore(inn).runs + ((ispl_teamScore(inn).wkts>=10)?'':('-'+ispl_teamScore(inn).wkts)) + '</span>' +
		'<span class="fb-overs"><span class="fb-overs-lab">OVERS -</span> <span class="fb-overs-val">' + fb_safe(oversStat,'0') + '</span></span>' +
		fb_revisedOversBadge + '</div>';

		/* --- last wicket + target + since last boundary --- */
		var targetForInfoBar = 0;
		var targetInfoBarDlsBadge = '';
		if(inn.inningNumber == 2){
		    /* DLS/VJD: prefer backend TARGET_RUNS*/
		    var fb_backendTargetForInfoBar = fb_statVal(inn, 'TARGET_RUNS');
		    if(fb_backendTargetForInfoBar !== ''){
		        targetForInfoBar = parseInt(fb_backendTargetForInfoBar, 10) || 0;
		        var fb_dlsTypeForInfoBar = fb_statVal(inn, 'DLS_TYPE');
		        if(fb_dlsTypeForInfoBar !== ''){
		            targetInfoBarDlsBadge = ' <span class="fb-target-dls">(' + fb_esc(fb_dlsTypeForInfoBar) + ')</span>';
		        }
		    } else {
		        var firstInnForTarget = fb_inningByNumber(dataToProcess, 1);
		        if(firstInnForTarget){
		            targetForInfoBar = (parseInt(ispl_teamScore(firstInnForTarget).runs,10) || 0) + 1;
		        }
		    }
		}
		html += '<div class="fb-infobar">' +'<span class="fb-lw">' + (lastWicketHtml ? ('<span class="fb-info-lab">LAST WKT:</span> ' + lastWicketHtml) : '') + '</span>' +
		    '<span class="fb-info-right">' +(inn.inningNumber == 2 ? '<span class="fb-target-info">' + '<span class="fb-info-lab">TARGET:</span> ' + '<b>' + targetForInfoBar + '</b>' + targetInfoBarDlsBadge + '</span>' : '') +
			 '<span class="fb-sb">' + '<span class="fb-info-lab">SINCE LAST B\'DRY:</span> ' + fb_safe(lastBoundaryBalls,'0') + ' BALLS' + '</span>' + '</span>' + '</div>';

		/* --- bowling table (shared header, 2 rows) --- */
		html += '<div class="fb-bowltable"><table>' + '<tr class="fb-tbl-head">' +  '<td class="fb-player-head">BOWLER</td>' +
		        '<td>F</td>' +  '<td>O</td>' + '<td>D</td>' + '<td>E</td>' + '</tr>' +
		    /* ---------- BOWLER 1 ---------- */
		    '<tr class="' + (bowl1.active ? '' : 'fb-row-empty') +  '">' +  '<td class="fb-tbl-name fb-player-cell">' + '<span class="fb-tbl-player-name">' + bowl1.name + '</span>' +
		            (bowl1.current ? '<i class="fas fa-circle fb-current-bowler"></i>' : '') +  '</td>' +
				/* FIGURES */
				'<td class="fb-bowler-fig">' +  '<b>' + bowl1.fig + '</b>' + '</td>' +
				/* OVERS */
				'<td class="fb-bowler-overs">' + bowl1.overs + '</td>' +
				/* DOTS */
				'<td class="fb-bowler-dots">' +  bowl1.dots + '</td>' +
				/* ECONOMY */
				'<td class="fb-bowler-econ">' +  bowl1.econ + '</td>' +
		    '</tr>' +
		    /* ---------- BOWLER 2 ---------- */
		    '<tr class="' + (bowl2.active ? '' : 'fb-row-empty') + '">' + '<td class="fb-tbl-name fb-player-cell">' +
		            '<span class="fb-tbl-player-name">' +  bowl2.name + '</span>' + ( bowl2.current ? '<i class="fas fa-circle fb-current-bowler"></i>' : '') + '</td>' +

				/* FIGURES */
				'<td class="fb-bowler-fig">' + '<b>' + bowl2.fig + '</b>' + '</td>' +
				/* OVERS */
				'<td class="fb-bowler-overs">' +  bowl2.overs + '</td>' +
				/* DOTS */
				'<td class="fb-bowler-dots">' +  bowl2.dots + '</td>' +
				/* ECONOMY */
				'<td class="fb-bowler-econ">' + bowl2.econ + '</td>' +
		    '</tr>' +
		'</table></div>';

	/* --- extras box */
	var extrasHtml = '<div class="fb-speed fb-extras">' +
		'<div class="fb-extras-top"><span class="fb-extras-top-lab">SPEED: </span><span class="fb-extras-top-val">' + fb_safe(lastBallSpeed,'-') + ' KPH</span></div>' +
		'<div class="fb-extras-bottom"><span class="fb-extras-total">EXTRAS: <span class="fb-extras-total-val">' + fb_safe(inn.totalExtras,'0') + '</span></span><span class="fb-extras-cells">';
	extrasCells.forEach(function(c){ extrasHtml += '<span class="fb-ex-cell"><span class="fb-ex-lab">' + c.lab + '</span> <span class="fb-ex-val">' + c.val + '</span></span>'; });
	extrasHtml += '</span></div></div>';
	html += extrasHtml;
	/* --- contextual box: phases / target / toss --- */
	html += contextHtml;

	/* --- this over --- */
	html += '<div class="fb-thisover"><span class="fb-to-label">' + thisOverLabel + '</span><span class="fb-to-runs">' + fb_esc(runsThisOver).toUpperCase() 
	    + '</span><span class="fb-balls ' + ballChipClass + '">' + ballChips + '</span></div>';
	/* --- stage stats table --- */
	var firstInningsStats = firstInning;
	var secondInningsStats = secondInning;

	var firstTeamFours = firstInningsStats ? fb_statVal(firstInningsStats, 'TEAM_FOURS') : '';
	var secondTeamFours = secondInningsStats ? fb_statVal(secondInningsStats, 'TEAM_FOURS') : '';
	var firstTeamSixes = firstInningsStats ? fb_statVal(firstInningsStats, 'TEAM_SIXES') : '';
	var secondTeamSixes = secondInningsStats ? fb_statVal(secondInningsStats, 'TEAM_SIXES') : '';
	var firstTeamNines = firstInningsStats ? fb_statVal(firstInningsStats, 'TEAM_NINES') : '';
	var secondTeamNines = secondInningsStats ? fb_statVal(secondInningsStats, 'TEAM_NINES') : '';
	var firstTeamReviews = firstInningsStats ? fb_statVal(firstInningsStats, 'REVIEWS') : '';
	var secondTeamReviews = secondInningsStats ? fb_statVal(secondInningsStats, 'REVIEWS') : '';
	var firstAtStage = firstInningsStats ? fb_statVal(firstInningsStats, 'TEAM_ATSTAGE') : '-';

	var secondAtStage = '-';
	if(inn.inningNumber == 2 && secondInningsStats){
	    var opponentAtStage = fb_statVal(secondInningsStats, 'OPP_ATSTAGE');
	    if(opponentAtStage !== undefined && opponentAtStage !== null && opponentAtStage !== ''){
	        firstAtStage = opponentAtStage;
	    }
	    secondAtStage = fb_statVal(secondInningsStats, 'TEAM_ATSTAGE');
	}

	   html += '<div class="fb-stage"><table>' +
	       '<tr>' +'<th>' + fb_esc(firstInningsScoreLabel) + '</th>' +'<th></th>' +'<th>' + fb_esc(secondInningsScoreLabel) + '</th>' + '</tr>' +
	       '<tr>' +'<td>' + fb_safe(firstTeamFours, '0') + '</td>' +'<td class="fb-mid-label">FOURS</td>' +'<td>' + fb_safe(secondTeamFours, '0') + '</td>' + '</tr>' +
	       '<tr>' +'<td>' + fb_safe(firstTeamSixes, '0') + '</td>' +'<td class="fb-mid-label">SIXES</td>' + '<td>' + fb_safe(secondTeamSixes, '0') + '</td>' + '</tr>' +
		   		   '<tr>' +'<td>' + fb_safe(firstTeamNines, '0') + '</td>' +'<td class="fb-mid-label">NINES</td>' + '<td>' + fb_safe(secondTeamNines, '0') + '</td>' + '</tr>' +
	       '<tr>' +'<td>' + fb_safe(firstAtStage, '-') + '</td>' +'<td class="fb-mid-label">AT THIS STAGE</td>' + '<td>' + fb_safe(secondAtStage, '-') + '</td>' +'</tr>' +
	       '<tr>' +'<td>' + fb_safe(firstTeamReviews, '0') + '</td>' +'<td class="fb-mid-label">REVIEWS</td>' + '<td>' + fb_safe(secondTeamReviews, '0') + '</td>' + '</tr>' +
	       '</table></div>';

	/* --- bottom-right contextual panel --- */
	html += bottomRightHtml;

	/* --- fall of wickets --- */
	html += '<div class="fb-fow"><div class="fb-fow-header-row"><div class="fb-fow-title">FOW</div><div class="fb-fow-nums">' +
		[1,2,3,4,5,6,7,8,9,10].map(function(n){ return '<div class="fb-fow-cell">' + n + '</div>'; }).join('') +
		'</div></div>' +
		'<div class="fb-fow-row"><div class="fb-fow-team-label">' + fb_esc(battingTeamName).toUpperCase() + '</div><div class="fb-fow-nums">' + fowCells + '</div></div>' +
		'</div>';

	/* --- right side panel: full batting scorecard + full bowling scorecard --- */
	/* TOSS*/
	var battingIsTossWinner = (inn.battingTeamId == tossWinnerTeamId);
	var bowlingIsTossWinner = (bowlingTeamId == tossWinnerTeamId);
	html += '<div class="fb-side-panel">';
	html += '  <div class="fb-side-bar"><span>' + fb_esc(battingTeamName).toUpperCase() + '</span>' + (battingIsTossWinner ? '<span class="fb-toss-tag">TOSS</span>' : '') + '</div>';
	html += '  <div class="fb-side-list">' + battingCardHtml + '</div>';
	html += '  <div class="fb-side-bar fb-side-bar-2"><span>' + fb_esc(bowlingTeamName).toUpperCase() + '</span>' + (bowlingIsTossWinner ? '<span class="fb-toss-tag">TOSS</span>' : '') + '</div>';
	html += '  <div class="fb-side-sub-head">' + '<span></span>' + '<span>F</span>' + '<span>O</span>' + '<span>D</span>' + '<span>E</span>' +'</div>';
	html += '  <div class="fb-side-list fb-side-list-bowl">' + (bowlingCardHtml || '<div class="fb-side-empty">No overs bowled yet</div>') + '</div>';
	html += '</div>';
	html += '</div>'; /* /.fb-grid */
	html += '</div>'; /* /#fruit_board */

	$root.html(html);
	fb_fitDismissals();
	document.getElementById('fruit_captions_div').style.display = '';
	fb_fitToViewport();
}

function fb_fitToViewport(){
	var board = document.getElementById('fruit_board');
	if(!board){ return; }
	fb_applyFit(board);
	
	requestAnimationFrame(function(){
		requestAnimationFrame(function(){
			fb_applyFit(document.getElementById('fruit_board'));
		});
	});
}

function fb_applyFit(board){
	if(!board || !board.isConnected){ return; }

	board.style.transform = 'none';
	var naturalW = board.offsetWidth || 1920;
	var naturalH = board.offsetHeight || 1;

	board.style.position = 'fixed';
	board.style.top = '0';
	board.style.left = '0';
	board.style.margin = '0';

	var scaleX = window.innerWidth / naturalW;
	var scaleY = window.innerHeight / naturalH;
	if(!isFinite(scaleX) || scaleX <= 0){ scaleX = 1; }
	if(!isFinite(scaleY) || scaleY <= 0){ scaleY = 1; }

	board.style.transformOrigin = 'top left';
	board.style.transform = 'scale(' + scaleX + ',' + scaleY + ')';
}

var fb_resizeTimer = null;
window.addEventListener('resize', function(){
	clearTimeout(fb_resizeTimer);
	fb_resizeTimer = setTimeout(fb_fitToViewport, 120);
});

if(window.document && document.fonts && document.fonts.ready){
	document.fonts.ready.then(function(){ fb_fitToViewport(); });
}