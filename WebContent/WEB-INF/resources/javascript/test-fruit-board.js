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

function tfb_buildInningsRows(dataToProcess){
    var ballsPerOverSetup = parseInt(dataToProcess.setup && dataToProcess.setup.ballsPerOver, 10) || 6;
    var rows = '';

    for(var tfb_i = 1; tfb_i <= 4; tfb_i++){
        var tfb_inn = fb_inningByNumber(dataToProcess, tfb_i);

        var tfb_overs   = tfb_inn ? (parseInt(tfb_inn.totalOvers, 10)   || 0) : 0;
        var tfb_balls   = tfb_inn ? (parseInt(tfb_inn.totalBalls, 10)   || 0) : 0;
        var tfb_runs    = tfb_inn ? (parseInt(tfb_inn.totalRuns, 10)    || 0) : 0;
        var tfb_wkts    = tfb_inn ? (parseInt(tfb_inn.totalWickets, 10) || 0) : 0;
        var tfb_ballsSoFar = (tfb_overs * ballsPerOverSetup) + tfb_balls;

        var tfb_hasBattingTeam = !!(tfb_inn && tfb_inn.battingTeamId);
        var tfb_hasPlayStarted = (tfb_ballsSoFar > 0 || tfb_runs > 0 || tfb_wkts > 0);

        var tfb_inningsStarted = !!(tfb_inn && tfb_hasBattingTeam && tfb_hasPlayStarted);

        var tfb_inningsLabel, tfb_scoreCell, tfb_oversCell, tfb_rrCell, tfb_orCell;

        if(tfb_inningsStarted){
            var tfb_teamName = fb_teamName(dataToProcess, tfb_inn.battingTeamId);
            if(!tfb_teamName){ tfb_teamName = '-'; }

            var tfb_teamInningsCount = 0;
            for(var tfb_j = 1; tfb_j <= tfb_i; tfb_j++){
                var tfb_priorInn = fb_inningByNumber(dataToProcess, tfb_j);
                if(tfb_priorInn && tfb_priorInn.battingTeamId == tfb_inn.battingTeamId){
                    tfb_teamInningsCount++;
                }
            }

            tfb_inningsLabel = fb_esc(tfb_teamName).toUpperCase() + ' - ' + tfb_teamInningsCount + 'st' + ' INNS ';
            tfb_scoreCell = tfb_teamScore(tfb_inn);
            tfb_oversCell = tfb_overBalls(tfb_overs, tfb_balls);
            tfb_rrCell    = tfb_runRate(tfb_runs, tfb_overs, tfb_balls, dataToProcess);
            tfb_orCell    = tfb_overRate(tfb_overs, tfb_balls, tfb_inn.duration);
        } else {
            tfb_inningsLabel = '-';
            tfb_scoreCell = '-';
            tfb_oversCell = '-';
            tfb_rrCell = '-';
            tfb_orCell = '-';
        }

        rows += '<tr>' +
            '<td class="fb-mid-label">' + tfb_inningsLabel + '</td>' +
            '<td>' + tfb_scoreCell + '</td>' +
            '<td>' + tfb_oversCell + '</td>' +
            '<td>' + tfb_rrCell + '</td>' +
            '<td>' + tfb_orCell + '</td>' +
            '</tr>';
    }

    return rows;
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

/* ==========================================================
   TEST MATCH HELPERS
   (ported from CricketFunctions.java: OverBalls / generateRunRate /
   calculateOverRate / getTeamScore / Plural)
   ========================================================== */
function tfb_overBalls(overs, balls){
	overs = parseInt(overs, 10) || 0;
	balls = parseInt(balls, 10) || 0;
	var totalBalls = (6 * overs) + balls;
	if(totalBalls <= 0){ return '0'; }
	var wholeOv = Math.floor(totalBalls / 6);
	var oddBalls = totalBalls - (6 * wholeOv);
	return oddBalls === 0 ? String(wholeOv) : (wholeOv + '.' + oddBalls);
}
function tfb_runRate(runs, overs, balls, dataToProcess){
	runs = parseInt(runs, 10) || 0;
	overs = parseInt(overs, 10) || 0;
	balls = parseInt(balls, 10) || 0;
	var ballsPerOver = parseInt(dataToProcess.setup && dataToProcess.setup.ballsPerOver, 10) || 6;
	var totalBalls = (overs * ballsPerOver) + balls;
	if(totalBalls <= 0){ return '0.00'; }
	var rate = (runs / totalBalls) * ballsPerOver;
	return rate.toFixed(2);
}
function tfb_overRate(overs, balls, durationInSeconds){
	overs = parseInt(overs, 10) || 0;
	balls = parseInt(balls, 10) || 0;
	durationInSeconds = parseInt(durationInSeconds, 10) || 0;
	if(durationInSeconds <= 0){ return '-'; }
	var totalOvers = overs + (balls / 6);
	var hours = durationInSeconds / 3600;
	return (totalOvers / hours).toFixed(2);
}
function tfb_teamScore(inn){
	var runs = fb_safe(inn.totalRuns, '0');
	var wkts = parseInt(inn.totalWickets, 10) || 0;
	if(wkts >= 10){ return String(runs); }
	return runs + '-' + wkts;
}
function tfb_plural(count){
	return (parseInt(count, 10) || 0) === 1 ? '' : 'S';
}
function tfb_localTime(){
	var d = new Date();
	var hours = d.getHours();
	var mins = d.getMinutes();
	var ampm = hours >= 12 ? 'PM' : 'AM';
	hours = hours % 12;
	if(hours === 0){ hours = 12; }
	var minsText = (mins < 10 ? '0' : '') + mins;
	return hours + ':' + minsText + ' ' + ampm;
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
    else if (/^4$/.test(txt) || /^6$/.test(txt)) {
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
	var target = firstInn ? ((parseInt(fb_safe(firstInn.totalRuns,'0'),10) || 0) + 1) : 0;

	var currentRuns = parseInt(fb_safe(inn.totalRuns,'0'),10) || 0;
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

function renderTestFruitBoard(dataToProcess){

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
	
	/* FULL TEAM NAMES FOR RIGHT SIDE SCORECARD */
	var battingSideTeamName = '';
	var bowlingSideTeamName = '';

	if (inn.battingTeamId == setup.homeTeamId) {
	    battingSideTeamName = setup.homeTeam.teamName1;
	} else if (inn.battingTeamId == setup.awayTeamId) {
	    battingSideTeamName = setup.awayTeam.teamName1;
	}

	if (bowlingTeamId == setup.homeTeamId) {
	    bowlingSideTeamName = setup.homeTeam.teamName1;
	} else if (bowlingTeamId == setup.awayTeamId) {
	    bowlingSideTeamName = setup.awayTeam.teamName1;
	}
	
	var oversStat = fb_statVal(inn, 'OVER' + inn.inningNumber);
	if(!oversStat){
		var _ov = fb_safe(inn.totalOvers, '0');
		var _bl = fb_safe(inn.totalBalls, '0');
		oversStat = _ov + '.' + _bl;
	}
	var ppRaw = fb_statVal(inn, 'POWERPLAY');
	var isPowerplay = (ppRaw && ppRaw !== '');
	if (String(setup.matchType || '').toUpperCase() === 'T20_TEST' && window.TFB_HIDE_POWERPLAY) {
	    isPowerplay = false;
	}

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

	/* ---------- TEST MATCH: overs remaining / over rate / reviews remaining ---------- */
	var contextHtml = '';
	{
	    var tfb_daysSessions = fb_arr(dataToProcess.match.daysSessions);
	    var tfb_lastSession = tfb_daysSessions.length ? tfb_daysSessions[tfb_daysSessions.length - 1] : null;
	    var tfb_oversRemaining = '-';
	    if(tfb_lastSession && dataToProcess.match.matchFinishTime && dataToProcess.match.matchFinishTime.max_overs){
	        var tfb_overBowledToday = 0;
	        tfb_daysSessions.forEach(function(s){
	            if(s && s.dayNumber == tfb_lastSession.dayNumber){
	                tfb_overBowledToday += (parseInt(s.totalBalls, 10) || 0);
	            }
	        });
			var tfb_maxOversParts = String(dataToProcess.match.matchFinishTime.max_overs).split('.');
			var tfb_maxBalls = ((parseInt(tfb_maxOversParts[0], 10) || 0) * 6) + (parseInt(tfb_maxOversParts[1], 10) || 0);
	        tfb_oversRemaining = tfb_overBalls(0, tfb_maxBalls - tfb_overBowledToday);
	    }
	    var tfb_currentOverRate = tfb_overRate(inn.totalOvers, inn.totalBalls, inn.duration);
	    var tfb_firstReviews = firstInning ? fb_safe(fb_statVal(firstInning, 'REVIEWS'), '0') : '0';
	    var tfb_secondReviews = secondInning ? fb_safe(fb_statVal(secondInning, 'REVIEWS'), '0') : '0';
	    var tfb_reviewsText = fb_esc(firstInningsTeamName) + ': ' + tfb_firstReviews +
	        (secondInning ? ('&nbsp;&nbsp;' + fb_esc(secondInningsTeamName) + ': ' + tfb_secondReviews) : '');

	    contextHtml = '<div class="fb-context fb-testinfo">' +
	        '<div class="fb-ti-row"><span class="fb-ti-label">OVERS REMAINING</span><span class="fb-ti-value">' + fb_esc(tfb_oversRemaining) + '</span></div>' +
			'<div class="fb-ti-row"><span class="fb-ti-label">NEW BALL DUE</span><span class="fb-ti-value">' + fb_safe(fb_statVal(inn, 'NEW_BALL_DUE'), '-') + ' OVERS</span></div>' +
	        '<div class="fb-ti-row"><span class="fb-ti-label">REVIEWS REMAINING</span><span class="fb-ti-value">' + tfb_reviewsText + '</span></div>' +
	        '</div>';
	}
	/* ---------- TEST MATCH: bottom-right panel dropped (no projected score / chase equation) ---------- */
	var bottomRightHtml = '';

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

				/* T20_TEST: show only batters who have batted (not out / out), hide "still to bat" */
				if (String(setup.matchType || '').toUpperCase() === 'T20_TEST' && !hasBatted) {
				    return;
				}
				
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
					'<span class="fb-bowl-dots">' + fb_safe(boc.maidens, '0') + '</span>' +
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
	html += '<div id="fruit_board" class="test-match-board">';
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
	        '<td>4s/6s</td>' + '<td>P\'SHIP</td>' +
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
		    /* PARTNERSHIP */
			'<td class="fb-tbl-pship">' + bat2.pship + '</td>'+
		'</tr>' +
	    '</table></div>';

	/* --- CRR / P'SHIP stacked column --- */
	if(inn.inningNumber == 2){
		var targetData = fb_getTargetData(dataToProcess, inn);
		var rrr = (targetData.remaningRuns <= 0) ? '-' : fb_generateRunRate(targetData.remaningRuns, 0, targetData.remaningBall, 2, targetData.ballsPerOver);
		html += '<div class="fb-crr fb-crr-split">' +
			'<div class="fb-crr-half"><span class="fb-crr-lab">CRR: </span><span class="fb-crr-val">' + fb_safe(inn.runRate,'-') + '</span></div>' +
			'</div>';
	} else {
		html += '<div class="fb-crr">CRR&nbsp;:&nbsp;' + fb_safe(inn.runRate,'-') + '</div>';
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
	var fb_followOnTeamId = parseInt(fb_statVal(inn, 'FOLLOW_ON_TEAM_ID'), 10) || 0;
	var fb_isFollowOn = (fb_followOnTeamId !== 0 && fb_followOnTeamId == inn.battingTeamId);

	html += '<div class="fb-score">' + (isPowerplay?'<span class="fb-pp-badge">POWERPLAY</span>':'') +
		'<span class="fb-team">' + fb_esc(battingTeamName).toUpperCase() +
			(fb_isFollowOn ? ' <span class="fb-followon-badge">F/O</span>' : '') + '</span>' +
		'<span class="fb-runs">' + fb_safe(inn.totalRuns,'0') + ((inn.totalWickets>=10)?'':('-'+fb_safe(inn.totalWickets,'0'))) + '</span>' +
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
		            targetForInfoBar = (parseInt(fb_safe(firstInnForTarget.totalRuns,'0'),10) || 0) + 1;
		        }
		    }
		}
		html += '<div class="fb-infobar">' +'<span class="fb-lw">' + (lastWicketHtml ? ('<span class="fb-info-lab">LAST WKT:</span> ' + lastWicketHtml) : '') + '</span>' +
			 '<span class="fb-localtime">' + '<span class="fb-info-lab">LOCAL TIME:</span> ' + tfb_localTime() + '</span>' + '</span>' + '</div>';

		/* --- bowling table (shared header, 2 rows) --- */
		html += '<div class="fb-bowltable"><table>' + '<tr class="fb-tbl-head">' +  '<td class="fb-player-head">BOWLER</td>' +
		        '<td>FIG</td>' +  '<td>OVR</td>' + '<td>ECON</td>' + '</tr>' +
		    /* ---------- BOWLER 1 ---------- */
		    '<tr class="' + (bowl1.active ? '' : 'fb-row-empty') +  '">' +  '<td class="fb-tbl-name fb-player-cell">' + '<span class="fb-tbl-player-name">' + bowl1.name + '</span>' +
		            (bowl1.current ? '<i class="fas fa-circle fb-current-bowler"></i>' : '') +  '</td>' +
				/* FIGURES */
				'<td class="fb-bowler-fig">' +  '<b>' + bowl1.fig + '</b>' + '</td>' +
				/* OVERS */
				'<td class="fb-bowler-overs">' + bowl1.overs + '</td>' +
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
	/* ---------- TEST MATCH: day/session header + innings summary table ---------- */
	var tfb_dayLabel = '-', tfb_sessionStatsLabel = '-';
	var tfb_sBalls = 0, tfb_sRuns = 0, tfb_sWkts = 0, tfb_sessionRunRate = '-';
	{
	    var tfb_sessions = fb_arr(dataToProcess.match.daysSessions);
	    var tfb_last = tfb_sessions.length ? tfb_sessions[tfb_sessions.length - 1] : null;
	    if(tfb_last){
	        tfb_dayLabel = 'DAY- ' + fb_safe(tfb_last.dayNumber,'-') + ' ,&nbsp;SESSION- ' + fb_safe(tfb_last.sessionNumber,'-');
	        tfb_sBalls = parseInt(tfb_last.totalBalls, 10) || 0;
	        tfb_sRuns = parseInt(tfb_last.totalRuns, 10) || 0;
	        tfb_sWkts = parseInt(tfb_last.totalWickets, 10) || 0;
	        tfb_sessionStatsLabel = tfb_overBalls(0, tfb_sBalls) + ' OVER' + tfb_plural(Math.floor(tfb_sBalls/6)) + ', ' +
	            tfb_sRuns + ' RUN' + tfb_plural(tfb_sRuns) + ', ' +
	            tfb_sWkts + ' WICKET' + tfb_plural(tfb_sWkts);
	        tfb_sessionRunRate = tfb_runRate(tfb_sRuns, 0, tfb_sBalls, dataToProcess);
	    }
	}
	/* ---------- TEST MATCH: projected info panel (bottom-right "bpanel") ---------- */
	bottomRightHtml = '<div class="fb-bpanel fb-test-projinfo">' +
	    '<div class="fb-ti-row fb-day-session-row">' + '<span class="fb-ti-value">' + tfb_dayLabel + '</span>' + '</div>' +
	    '<div class="fb-ti-row">' + '<span class="fb-ti-label">OVERS</span>' + '<span class="fb-ti-value">' + tfb_overBalls(0, tfb_sBalls) + '</span>' + '</div>' +
	    '<div class="fb-ti-row">' +  '<span class="fb-ti-label">RUNS</span>' +  '<span class="fb-ti-value">' + tfb_sRuns + '</span>' + '</div>' +
	    '<div class="fb-ti-row">' +  '<span class="fb-ti-label">WICKETS</span>' + '<span class="fb-ti-value">' + tfb_sWkts + '</span>' + '</div>' +
	    '<div class="fb-ti-row">' + '<span class="fb-ti-label">SESSION RR</span>' + '<span class="fb-ti-value">' + tfb_sessionRunRate + '</span>' + '</div>' +
	'</div>';

		var tfb_inningsRows = tfb_buildInningsRows(dataToProcess);

		var tfb_equationText = fb_safe(fb_statVal(inn, 'EQUATION'), '-');
		if(window.TFB_SHOW_BOWLING_EQUATION){
			var tfb_altEquation = fb_statVal(inn, 'EQUATION_BOWLING');
			if(tfb_altEquation !== ''){ tfb_equationText = tfb_altEquation; }
		}
	html += '<div class="fb-stage fb-testinnings">' +
	    '<div class="fb-stage-equation">' + fb_esc(tfb_equationText) + '</div>' +
	    '<table>' +
	        '<tr><th>INNINGS</th><th>SCORE</th><th>OVERS</th><th>RUN RATE</th><th>OVER RATE</th></tr>' +
	        tfb_inningsRows +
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
	html += '  <div class="fb-side-bar"><span>' + fb_esc(battingSideTeamName).toUpperCase()+ '</span>' + (battingIsTossWinner ? '<span class="fb-toss-tag">TOSS</span>' : '') + '</div>';
	html += '  <div class="fb-side-list">' + battingCardHtml + '</div>';
	html += '  <div class="fb-side-bar fb-side-bar-2"><span>' + fb_esc(bowlingSideTeamName).toUpperCase() + '</span>' + (bowlingIsTossWinner ? '<span class="fb-toss-tag">TOSS</span>' : '') + '</div>';
	html += '  <div class="fb-side-sub-head">' + '<span></span>' + '<span>F</span>' + '<span>O</span>' + '<span>M</span>' + '<span>E</span>' +'</div>';
	html += '  <div class="fb-side-list fb-side-list-bowl">' + (bowlingCardHtml || '<div class="fb-side-empty">No overs bowled yet</div>') + '</div>';
	html += '</div>';
	html += '</div>'; /* /.fb-grid */
	html += '</div>'; /* /#fruit_board */

	$root.html(html);
	fb_fitDismissals();
	document.getElementById('fruit_captions_div').style.display = '';
	fb_fitToViewport();
}

function tfb_toggleEquation(){
	window.TFB_SHOW_BOWLING_EQUATION = !window.TFB_SHOW_BOWLING_EQUATION;
	if(window.LAST_MATCH_DATA){
		renderTestFruitBoard(window.LAST_MATCH_DATA);
	}
}

function tfb_togglePowerplay(){
    window.TFB_HIDE_POWERPLAY = !window.TFB_HIDE_POWERPLAY;
    if(window.LAST_MATCH_DATA){
        renderTestFruitBoard(window.LAST_MATCH_DATA);
    }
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