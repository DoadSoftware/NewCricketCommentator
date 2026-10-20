package com.cricket.controller;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileFilter;
import java.io.FileReader;
import java.io.IOException;
import java.lang.reflect.InvocationTargetException;
import java.net.URISyntaxException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import com.cricket.model.Statistics;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.xml.bind.JAXBContext;
import jakarta.xml.bind.JAXBException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.ModelMap;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import com.cricket.containers.Configurations;
import com.cricket.containers.Functions;
import com.cricket.model.BattingCard;
import com.cricket.model.BowlingCard;
import com.cricket.model.DaySession;
import com.cricket.model.EventFile;
import com.cricket.model.Ground;
import com.cricket.model.Inning;
import com.cricket.model.Match;
import com.cricket.model.MatchStats;
import com.cricket.model.MatchStatsData;
import com.cricket.model.MatchAllData;
import com.cricket.model.Player;
import com.cricket.model.Review;
import com.cricket.model.Season;
import com.cricket.model.Setup;
import com.cricket.model.Team;
import com.cricket.service.CricketService;
import com.cricket.util.CricketFunctions;
import com.cricket.util.CricketUtil;
import com.cricket.model.PlayerCareerBreakdown;
import com.cricket.model.PlayerStatsBucket;
import com.cricket.model.PlayerMatchLog;
import com.Ae_Third_Party_Xml.AE_Last_Ball;
import com.fasterxml.jackson.core.exc.StreamWriteException;
import com.fasterxml.jackson.databind.DatabindException;
import com.fasterxml.jackson.databind.ObjectMapper;
@Controller
public class IndexController
{
	@Autowired
	CricketService cricketService;
	public static Configurations session_Configurations;
	public static MatchAllData session_match;
	public static String session_selected_broadcaster;
	public static String session_selected_speed = "with_speed";
	public static String session_selected_review = "with_review";
	public static String session_selected_client = "";
	public static MatchStats MatchStats;
	String session_selected_page;
	boolean bowler_Found = false;
	public boolean match_file_change = false;
	public static long time_elapsed = 0;
	public static long last_setup_time_stamp = 0;
	public static long last_match_time_stamp = 0;
	public static long last_event_time_stamp = 0;
	private static long lastSpeedFileTimeStamp = 0;
	private static long speedDisplayUntil = 0;
	private static String currentSpeed = "-";
	private static Map<Integer, MatchStatsData> battingBestScores = new LinkedHashMap<>();
	public static List<Team> session_team = new ArrayList<>();
	public static List<Ground> session_ground = new ArrayList<>();
	public static List<Player> session_players = new ArrayList<>();
	public static ObjectMapper objectMapper = new ObjectMapper();
	int bowler = 0;

	/*
	 * Maps the "Select Client" dropdown value (same 1-5 values as
	 * NewFruitOutput's select_Client) to the logo file inside
	 * WebContent/WEB-INF/resources/Images/. Rename the client logo
	 * files to these exact names when adding them to that folder.
	 */
	private static String getClientLogoFile(String select_Client) {
		if(select_Client == null) {
			return "";
		}
		switch(select_Client.trim()) {
		case "1":
			return "BCCI.png";
		case "2":
			return "absolut.png";
		case "3":
			return "ICC.png";
		case "4":
			return "Rise.png";
		case "5":
			return "wildTrack.png";
		default:
			return "";
		}
	}
	
	// TEST MATCH FOLLOW-ON DETECTION
	private static int getFollowOnTeamId(MatchAllData matchData) {
		if (matchData == null || matchData.getSetup() == null || matchData.getMatch() == null
				|| matchData.getMatch().getInning() == null) {
			return 0;
		}
		String matchType = matchData.getSetup().getMatchType();
		if (matchType == null || !matchType.equalsIgnoreCase(CricketUtil.TEST)) {
			return 0;
		}
		String followOn = matchData.getSetup().getFollowOn();
		if (followOn == null || !followOn.equalsIgnoreCase("yes")) {
			return 0;
		}
		for (Inning inn : matchData.getMatch().getInning()) {
			if (inn != null && inn.getInningNumber() == 2) {
				return inn.getBattingTeamId();
			}
		}
		return 0;
	}

	@RequestMapping(value = {"/","/initialise"}, method={RequestMethod.GET,RequestMethod.POST})
	public String initialisePage(ModelMap model) throws JAXBException
	{
		model.addAttribute("match_files", new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.MATCHES_DIRECTORY).listFiles(new FileFilter() {
			@Override
		    public boolean accept(File pathname) {
		        String name = pathname.getName().toLowerCase();
		        return name.endsWith(".json") && pathname.isFile();
		    }
		}));
		if(new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.CONFIGURATIONS_DIRECTORY + CricketUtil.COMMENTATOR_XML).exists()) {
session_Configurations = (Configurations)JAXBContext.newInstance(Configurations.class).createUnmarshaller().unmarshal(
new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.CONFIGURATIONS_DIRECTORY + CricketUtil.COMMENTATOR_XML));
} else {
session_Configurations = new Configurations();
			JAXBContext.newInstance(Configurations.class).createMarshaller().marshal(session_Configurations,
					new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.CONFIGURATIONS_DIRECTORY + CricketUtil.COMMENTATOR_XML));
}
		return "initialise";
	}
	@RequestMapping(value = {"/change_to_teams","change_to_ident","change_to_fruit","/change_to_testfruit"}, method={RequestMethod.GET,RequestMethod.POST})
	public String processUserSelectionData(ModelMap model,HttpServletRequest request)
					throws IllegalAccessException, InvocationTargetException, JAXBException, StreamWriteException, DatabindException, IOException, URISyntaxException
	{
		if(request.getRequestURI().contains("change_to_teams")) {
			session_selected_page = "teams";
			model.addAttribute("session_selected_page", session_selected_page);
			model.addAttribute("session_match", session_match);
			model.addAttribute("session_client_logo", getClientLogoFile(session_selected_client));
			return "teams";
		}else if(request.getRequestURI().contains("change_to_ident")) {
			session_selected_page = "ident";
			model.addAttribute("session_selected_page", session_selected_page);
			model.addAttribute("session_match", session_match);
			model.addAttribute("session_client_logo", getClientLogoFile(session_selected_client));
			return "ident";
		}else if (request.getRequestURI().contains("change_to_testfruit")) {
	        session_selected_page = "testfruit";
	        model.addAttribute("session_selected_page", session_selected_page);
	        model.addAttribute("session_match", session_match);
	        model.addAttribute("session_client_logo", getClientLogoFile(session_selected_client));
	        return "testfruit";
	    }else {
			session_selected_page = "fruit";
			model.addAttribute("session_selected_page", session_selected_page);
			model.addAttribute("session_match", session_match);
			model.addAttribute("session_client_logo", getClientLogoFile(session_selected_client));
			return "fruit";
		}
	}
	@RequestMapping(value = {"commentator"}, method={RequestMethod.GET,RequestMethod.POST})
	public String commentatorPage(ModelMap model,
			@RequestParam(value = "select_page", required = false, defaultValue = "") String select_page,
			@RequestParam(value = "select_inning", required = false, defaultValue = "") String select_inning,
			@RequestParam(value = "select_broadcaster", required = false, defaultValue = "") String select_broadcaster,
			@RequestParam(value = "select_cricket_matches", required = false, defaultValue = "") String selectedMatch,
			@RequestParam(value = "select_speed", required = false, defaultValue = "with_speed") String select_speed,
		    @RequestParam(value = "select_review", required = false, defaultValue = "with_review") String select_review,
		    @RequestParam(value = "select_Client", required = false, defaultValue = "") String select_Client)
					throws IllegalAccessException, InvocationTargetException, JAXBException, StreamWriteException, DatabindException, IOException, URISyntaxException
	{
		session_selected_page = select_page;
		session_selected_broadcaster = select_broadcaster;
		session_selected_speed = select_speed;
		session_selected_review = select_review;
		session_selected_client = select_Client;
		last_match_time_stamp = new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.MATCHES_DIRECTORY + selectedMatch).lastModified();
		last_setup_time_stamp = new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.SETUP_DIRECTORY + selectedMatch).lastModified();
		last_event_time_stamp = new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.EVENT_DIRECTORY + selectedMatch).lastModified();
		session_Configurations = new Configurations(selectedMatch, select_broadcaster);
		session_Configurations.setClientLogo(select_Client);
		JAXBContext.newInstance(Configurations.class).createMarshaller().marshal(session_Configurations,
				new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.CONFIGURATIONS_DIRECTORY + CricketUtil.COMMENTATOR_XML));
		//session_match.setMatch(new Match());
		session_match = new MatchAllData();
		if(new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.SETUP_DIRECTORY +
				selectedMatch).exists()) {
			session_match.setSetup(new ObjectMapper().readValue(new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.SETUP_DIRECTORY +
					selectedMatch), Setup.class));
			session_match.setMatch(new ObjectMapper().readValue(new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.MATCHES_DIRECTORY +
					selectedMatch), Match.class));
			for (Inning inning : session_match.getMatch().getInning()) {
			    if (inning.getBattingCard() != null) {
			        Collections.sort(inning.getBattingCard());
			    }
			}
		}
		if(new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.EVENT_DIRECTORY +
				selectedMatch).exists()) {
			session_match.setEventFile(new ObjectMapper().readValue(new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.EVENT_DIRECTORY +
					selectedMatch), EventFile.class));
		}
		session_team =  cricketService.getTeams();
		session_ground =  cricketService.getGrounds();
		session_players = cricketService.getAllPlayer();
		
//		// =====================================================
//		// TEMP1
//		// =====================================================
//
//		// =====================================================
//		// CRICKET CSV STATS TEST
//		// DATABASE PLAYER ONLINE ID -> CSV PLAYER ID
//		// CSV HISTORICAL DATA + CURRENT MATCH DATA
//		// =====================================================
//
//		battingBestScores = new LinkedHashMap<>();
//
//		CricketFunctions.readAllCricketStats(
//		        CricketUtil.KADAMBA_DIRECTORY,
//		        battingBestScores
//		);
//
//		System.out.println();
//		System.out.println("==================================================");
//		System.out.println("[CRICKET STATS] DATABASE -> CSV PLAYER MATCH TEST");
//		System.out.println("==================================================");
//
//		// =====================================================
//		// CURRENT INNING
//		// =====================================================
//
//		for (Inning inn : session_match.getMatch().getInning()) {
//
//		    if (inn.getIsCurrentInning() != null
//		            && inn.getIsCurrentInning()
//		                    .equalsIgnoreCase(CricketUtil.YES)
//		            && inn.getBattingCard() != null) {
//
//		        // =================================================
//		        // CURRENT MATCH PLAYERS
//		        // =================================================
//
//		        for (BattingCard bc : inn.getBattingCard()) {
//
//		            if (bc == null) {
//		                continue;
//		            }
//
//		            if (bc.getStatus() == null
//		                    || !bc.getStatus()
//		                            .equalsIgnoreCase(CricketUtil.NOT_OUT)) {
//		                continue;
//		            }
//
//		            // =================================================
//		            // FIND DATABASE PLAYER
//		            // =================================================
//
//		            Player databasePlayer = null;
//
//		            for (Player p : session_players) {
//
//		                if (p != null
//		                        && p.getPlayerId() == bc.getPlayerId()) {
//
//		                    databasePlayer = p;
//		                    break;
//		                }
//		            }
//
//		            if (databasePlayer == null) {
//
//		                System.out.println(
//		                        "[CRICKET STATS] Database player not found "
//		                        + "for Match Player ID: "
//		                        + bc.getPlayerId());
//
//		                continue;
//		            }
//
//		            // =================================================
//		            // GET ONLINE ID FROM DATABASE
//		            // =================================================
//
//		            Long onlineId = databasePlayer.getOnlineId();
//
//		            if (onlineId == null) {
//
//		                System.out.println(
//		                        "[CRICKET STATS] Online ID is NULL for player: "
//		                        + databasePlayer.getFull_name());
//
//		                continue;
//		            }
//
//		            int csvPlayerId = onlineId.intValue();
//
//		            // =================================================
//		            // MATCH DATABASE ONLINE ID WITH CSV PLAYER ID
//		            // =================================================
//
//		            MatchStatsData playerStats =
//		                    battingBestScores.get(csvPlayerId);
//
//		            System.out.println();
//		            System.out.println(
//		                    "==================================================");
//
//		            System.out.println(
//		                    "[CRICKET STATS] DATABASE PLAYER");
//
//		            System.out.println(
//		                    "Player Name      : "
//		                    + databasePlayer.getFull_name());
//
//		            System.out.println(
//		                    "Database ID      : "
//		                    + databasePlayer.getPlayerId());
//
//		            System.out.println(
//		                    "Database Online ID: "
//		                    + onlineId);
//
//		            System.out.println(
//		                    "CSV Player ID    : "
//		                    + csvPlayerId);
//
//		            // =================================================
//		            // CSV PLAYER NOT FOUND
//		            // =================================================
//
//		            if (playerStats == null) {
//
//		                System.out.println(
//		                        "[CRICKET STATS] NO CSV DATA FOUND");
//
//		                System.out.println(
//		                        "CSV Player ID "
//		                        + csvPlayerId
//		                        + " does not exist in MatchStatsData");
//
//		                System.out.println(
//		                        "==================================================");
//
//		                continue;
//		            }
//
//		            // =================================================
//		            // CSV PLAYER FOUND
//		            // =================================================
//
//		            System.out.println(
//		                    "[CRICKET STATS] DATABASE ONLINE ID "
//		                    + "MATCHED CSV PLAYER ID");
//
//		            System.out.println(
//		                    "CSV Player : "
//		                    + playerStats.getPlayer());
//
//		            System.out.println(
//		                    "CSV Team   : "
//		                    + playerStats.getTeam());
//
//		            // =================================================
//		            // CURRENT MATCH DATA
//		            // =================================================
//
//		            int currentRuns = bc.getRuns();
//		            int currentBalls = bc.getBalls();
//		            int currentFours = bc.getFours();
//		            int currentSixes = bc.getSixes();
//
//		            boolean currentNotOut =
//		                    bc.getStatus() != null
//		                    && bc.getStatus()
//		                            .equalsIgnoreCase(
//		                                    CricketUtil.NOT_OUT);
//
//		            boolean currentDismissed = !currentNotOut;
//
//		            // =================================================
//		            // BEFORE CURRENT MATCH
//		            // =================================================
//
//		            System.out.println();
//		            System.out.println(
//		                    "---------- CSV DATA BEFORE ----------");
//
//		            System.out.println(
//		                    "T20I Runs : "
//		                    + playerStats
//		                            .getBattingBestScores()
//		                            .getT20iRuns());
//
//		            System.out.println(
//		                    "Career Runs : "
//		                    + playerStats
//		                            .getBattingBestScores()
//		                            .getCareerRuns());
//
//		            System.out.println(
//		                    "Best T20I : "
//		                    + playerStats
//		                            .getBattingBestScores()
//		                            .getBestT20I());
//
//		            // =================================================
//		            // CURRENT MATCH
//		            // =================================================
//
//		            System.out.println();
//		            System.out.println(
//		                    "---------- CURRENT MATCH ----------");
//
//		            System.out.println(
//		                    "Format : T20I");
//
//		            System.out.println(
//		                    "Runs   : " + currentRuns);
//
//		            System.out.println(
//		                    "Balls  : " + currentBalls);
//
//		            System.out.println(
//		                    "Fours  : " + currentFours);
//
//		            System.out.println(
//		                    "Sixes  : " + currentSixes);
//
//		            System.out.println(
//		                    "Status : " + bc.getStatus());
//
//		            // =================================================
//		            // 01 - BATTING BEST SCORES
//		            // =================================================
//
//		            playerStats
//		                    .getBattingBestScores()
//		                    .setT20iRuns(
//		                            playerStats
//		                                    .getBattingBestScores()
//		                                    .getT20iRuns()
//		                                    + currentRuns
//		                    );
//
//		            playerStats
//		                    .getBattingBestScores()
//		                    .setCareerRuns(
//		                            playerStats
//		                                    .getBattingBestScores()
//		                                    .getCareerRuns()
//		                                    + currentRuns
//		                    );
//
//		            // =================================================
//		            // UPDATE BEST T20I
//		            // =================================================
//
//		            String oldBestText =
//		                    playerStats
//		                            .getBattingBestScores()
//		                            .getBestT20I();
//
//		            int oldBest = 0;
//
//		            try {
//
//		                if (oldBestText != null
//		                        && !oldBestText.trim().isEmpty()) {
//
//		                    oldBest = Integer.parseInt(
//		                            oldBestText
//		                                    .replace("*", "")
//		                                    .trim()
//		                    );
//		                }
//
//		            } catch (Exception e) {
//
//		                System.out.println(
//		                        "[CRICKET STATS] Could not parse Best T20I: "
//		                        + oldBestText);
//		            }
//
//		            if (currentRuns > oldBest) {
//
//		                playerStats
//		                        .getBattingBestScores()
//		                        .setBestT20I(
//		                                String.valueOf(currentRuns)
//		                        );
//		            }
//
//		            // =================================================
//		            // 02 - BATTING BY POSITION
//		            // =================================================
//
//		            int currentPosition =
//		                    bc.getBatterPosition();
//
//		            if (currentPosition <= 0) {
//
//		                currentPosition =
//		                        inn.getBattingCard().indexOf(bc) + 1;
//		            }
//
//		            MatchStatsData.ByPosition positionData = null;
//
//		            for (MatchStatsData.ByPosition data :
//		                    playerStats.getBattingByPosition()) {
//
//		                if (data.getPosition() != null
//		                        && data.getPosition()
//		                                .equalsIgnoreCase(
//		                                        String.valueOf(
//		                                                currentPosition))) {
//
//		                    positionData = data;
//		                    break;
//		                }
//		            }
//
//		            if (positionData != null) {
//
//		                positionData.setMatches(
//		                        positionData.getMatches() + 1);
//
//		                positionData.setRuns(
//		                        positionData.getRuns() + currentRuns);
//
//		                positionData.setBallsFaced(
//		                        positionData.getBallsFaced()
//		                                + currentBalls);
//
//		                if (currentDismissed) {
//
//		                    positionData.setDismissals(
//		                            positionData.getDismissals() + 1);
//		                }
//
//		                if (positionData.getBallsFaced() > 0) {
//
//		                    positionData.setStrikeRate(
//		                            Math.round(
//		                                    ((double)
//		                                            positionData.getRuns()
//		                                            / positionData
//		                                                    .getBallsFaced())
//		                                            * 10000.0
//		                            ) / 100.0
//		                    );
//		                }
//
//		                if (positionData.getDismissals() > 0) {
//
//		                    positionData.setAverage(
//		                            Math.round(
//		                                    ((double)
//		                                            positionData.getRuns()
//		                                            / positionData
//		                                                    .getDismissals())
//		                                            * 100.0
//		                            ) / 100.0
//		                    );
//		                }
//		            }
//
//		            // =================================================
//		            // 03 - BATTING BY YEAR
//		            // =================================================
//
//		            int currentYear = 2026;
//
//		            MatchStatsData.ByYear yearData = null;
//
//		            for (MatchStatsData.ByYear data :
//		                    playerStats.getBattingByYear()) {
//
//		                if (data.getYear() == currentYear) {
//
//		                    yearData = data;
//		                    break;
//		                }
//		            }
//
//		            if (yearData != null) {
//
//		                yearData.setMatches(
//		                        yearData.getMatches() + 1);
//
//		                yearData.setRuns(
//		                        yearData.getRuns() + currentRuns);
//
//		                yearData.setBallsFaced(
//		                        yearData.getBallsFaced()
//		                                + currentBalls);
//
//		                if (currentDismissed) {
//
//		                    yearData.setDismissals(
//		                            yearData.getDismissals() + 1);
//		                }
//
//		                if (yearData.getBallsFaced() > 0) {
//
//		                    yearData.setStrikeRate(
//		                            Math.round(
//		                                    ((double)
//		                                            yearData.getRuns()
//		                                            / yearData
//		                                                    .getBallsFaced())
//		                                            * 10000.0
//		                            ) / 100.0
//		                    );
//		                }
//
//		                if (yearData.getDismissals() > 0) {
//
//		                    yearData.setAverage(
//		                            Math.round(
//		                                    ((double)
//		                                            yearData.getRuns()
//		                                            / yearData
//		                                                    .getDismissals())
//		                                            * 100.0
//		                            ) / 100.0
//		                    );
//		                }
//		            }
//
//		            // =================================================
//		            // 04 - BATTING VS OPPONENT
//		            // =================================================
//
//		            String currentOpponent = "Afghanistan";
//
//		            MatchStatsData.VsOpponent opponentData = null;
//
//		            for (MatchStatsData.VsOpponent data :
//		                    playerStats.getBattingVsOpponent()) {
//
//		                if (data.getOpponent() != null
//		                        && data.getOpponent()
//		                                .equalsIgnoreCase(
//		                                        currentOpponent)) {
//
//		                    opponentData = data;
//		                    break;
//		                }
//		            }
//
//		            if (opponentData != null) {
//
//		                opponentData.setMatches(
//		                        opponentData.getMatches() + 1);
//
//		                opponentData.setRuns(
//		                        opponentData.getRuns() + currentRuns);
//
//		                opponentData.setBallsFaced(
//		                        opponentData.getBallsFaced()
//		                                + currentBalls);
//
//		                if (currentNotOut) {
//
//		                    opponentData.setNotOuts(
//		                            opponentData.getNotOuts() + 1);
//
//		                } else {
//
//		                    opponentData.setDismissals(
//		                            opponentData.getDismissals() + 1);
//		                }
//
//		                if (opponentData.getBallsFaced() > 0) {
//
//		                    opponentData.setStrikeRate(
//		                            Math.round(
//		                                    ((double)
//		                                            opponentData.getRuns()
//		                                            / opponentData
//		                                                    .getBallsFaced())
//		                                            * 10000.0
//		                            ) / 100.0
//		                    );
//		                }
//
//		                if (opponentData.getDismissals() > 0) {
//
//		                    opponentData.setAverage(
//		                            Math.round(
//		                                    ((double)
//		                                            opponentData.getRuns()
//		                                            / opponentData
//		                                                    .getDismissals())
//		                                            * 100.0
//		                            ) / 100.0
//		                    );
//		                }
//		            }
//
//		            // =================================================
//		            // 05 - SCORE DISTRIBUTION
//		            // =================================================
//
//		            String currentScoreBand;
//
//		            if (currentRuns == 0) {
//
//		                currentScoreBand = "Duck (0)";
//
//		            } else if (currentRuns <= 10) {
//
//		                currentScoreBand = "1-10";
//
//		            } else if (currentRuns <= 20) {
//
//		                currentScoreBand = "11-20";
//
//		            } else if (currentRuns <= 30) {
//
//		                currentScoreBand = "21-30";
//
//		            } else if (currentRuns <= 50) {
//
//		                currentScoreBand = "31-50";
//
//		            } else if (currentRuns <= 75) {
//
//		                currentScoreBand = "51-75";
//
//		            } else if (currentRuns <= 99) {
//
//		                currentScoreBand = "76-99";
//
//		            } else {
//
//		                currentScoreBand = "100+";
//		            }
//
//		            MatchStatsData.ScoreDistribution scoreData = null;
//
//		            for (MatchStatsData.ScoreDistribution data :
//		                    playerStats
//		                            .getBattingScoreDistribution()) {
//
//		                if (data.getScoreBand() != null
//		                        && data.getScoreBand()
//		                                .equalsIgnoreCase(
//		                                        currentScoreBand)) {
//
//		                    scoreData = data;
//		                    break;
//		                }
//		            }
//
//		            if (scoreData != null) {
//
//		                scoreData.setOccurrences(
//		                        scoreData.getOccurrences() + 1);
//
//		                scoreData.setRuns(
//		                        scoreData.getRuns() + currentRuns);
//
//		                scoreData.setBallsFaced(
//		                        scoreData.getBallsFaced()
//		                                + currentBalls);
//
//		                if (currentNotOut) {
//
//		                    scoreData.setNotOuts(
//		                            scoreData.getNotOuts() + 1);
//		                }
//		            }
//
//		            // =================================================
//		            // 06 - BATTING BY COUNTRY
//		            // =================================================
//
//		            String currentCountry = "India";
//
//		            MatchStatsData.ByCountry countryData = null;
//
//		            for (MatchStatsData.ByCountry data :
//		                    playerStats.getBattingByCountry()) {
//
//		                if (data.getCountry() != null
//		                        && data.getCountry()
//		                                .equalsIgnoreCase(
//		                                        currentCountry)) {
//
//		                    countryData = data;
//		                    break;
//		                }
//		            }
//
//		            if (countryData != null) {
//
//		                countryData.setMatches(
//		                        countryData.getMatches() + 1);
//
//		                countryData.setRuns(
//		                        countryData.getRuns() + currentRuns);
//
//		                countryData.setBallsFaced(
//		                        countryData.getBallsFaced()
//		                                + currentBalls);
//
//		                if (currentNotOut) {
//
//		                    countryData.setNotOuts(
//		                            countryData.getNotOuts() + 1);
//
//		                } else {
//
//		                    countryData.setDismissals(
//		                            countryData.getDismissals() + 1);
//		                }
//
//		                if (countryData.getBallsFaced() > 0) {
//
//		                    countryData.setStrikeRate(
//		                            Math.round(
//		                                    ((double)
//		                                            countryData.getRuns()
//		                                            / countryData
//		                                                    .getBallsFaced())
//		                                            * 10000.0
//		                            ) / 100.0
//		                    );
//		                }
//
//		                if (countryData.getDismissals() > 0) {
//
//		                    countryData.setAverage(
//		                            Math.round(
//		                                    ((double)
//		                                            countryData.getRuns()
//		                                            / countryData
//		                                                    .getDismissals())
//		                                            * 100.0
//		                            ) / 100.0
//		                    );
//		                }
//		            }
//
//		            // =================================================
//		            // FINAL RESULT
//		            // =================================================
//
//		            System.out.println();
//		            System.out.println(
//		                    "==================================================");
//
//		            System.out.println(
//		                    "[CSV + CURRENT MATCH] AFTER ADDING CURRENT T20I");
//
//		            System.out.println(
//		                    "==================================================");
//
//		            System.out.println(
//		                    "Player          : "
//		                    + playerStats.getPlayer());
//
//		            System.out.println(
//		                    "CSV Player ID   : "
//		                    + playerStats.getPlayerId());
//
//		            System.out.println(
//		                    "Database Online : "
//		                    + onlineId);
//
//		            System.out.println();
//
//		            System.out.println(
//		                    "----- BATTING BEST SCORES -----");
//
//		            System.out.println(
//		                    "T20I Runs       : "
//		                    + playerStats
//		                            .getBattingBestScores()
//		                            .getT20iRuns());
//
//		            System.out.println(
//		                    "Career Runs     : "
//		                    + playerStats
//		                            .getBattingBestScores()
//		                            .getCareerRuns());
//
//		            System.out.println(
//		                    "Best T20I       : "
//		                    + playerStats
//		                            .getBattingBestScores()
//		                            .getBestT20I());
//
//		            if (positionData != null) {
//
//		                System.out.println();
//		                System.out.println(
//		                        "----- BY POSITION "
//		                        + currentPosition
//		                        + " -----");
//
//		                System.out.println(
//		                        "Matches         : "
//		                        + positionData.getMatches());
//
//		                System.out.println(
//		                        "Runs            : "
//		                        + positionData.getRuns());
//
//		                System.out.println(
//		                        "Balls           : "
//		                        + positionData.getBallsFaced());
//
//		                System.out.println(
//		                        "Dismissals      : "
//		                        + positionData.getDismissals());
//
//		                System.out.println(
//		                        "Strike Rate     : "
//		                        + positionData.getStrikeRate());
//
//		                System.out.println(
//		                        "Average         : "
//		                        + positionData.getAverage());
//		            }
//
//		            if (yearData != null) {
//
//		                System.out.println();
//		                System.out.println(
//		                        "----- BY YEAR "
//		                        + currentYear
//		                        + " -----");
//
//		                System.out.println(
//		                        "Matches         : "
//		                        + yearData.getMatches());
//
//		                System.out.println(
//		                        "Runs            : "
//		                        + yearData.getRuns());
//
//		                System.out.println(
//		                        "Balls           : "
//		                        + yearData.getBallsFaced());
//
//		                System.out.println(
//		                        "Dismissals      : "
//		                        + yearData.getDismissals());
//		            }
//
//		            if (opponentData != null) {
//
//		                System.out.println();
//		                System.out.println(
//		                        "----- VS "
//		                        + currentOpponent
//		                        + " -----");
//
//		                System.out.println(
//		                        "Matches         : "
//		                        + opponentData.getMatches());
//
//		                System.out.println(
//		                        "Runs            : "
//		                        + opponentData.getRuns());
//
//		                System.out.println(
//		                        "Balls           : "
//		                        + opponentData.getBallsFaced());
//
//		                System.out.println(
//		                        "Not Outs        : "
//		                        + opponentData.getNotOuts());
//
//		                System.out.println(
//		                        "Dismissals      : "
//		                        + opponentData.getDismissals());
//		            }
//
//		            if (scoreData != null) {
//
//		                System.out.println();
//		                System.out.println(
//		                        "----- SCORE DISTRIBUTION -----");
//
//		                System.out.println(
//		                        "Score Band      : "
//		                        + scoreData.getScoreBand());
//
//		                System.out.println(
//		                        "Occurrences     : "
//		                        + scoreData.getOccurrences());
//
//		                System.out.println(
//		                        "Runs            : "
//		                        + scoreData.getRuns());
//
//		                System.out.println(
//		                        "Balls           : "
//		                        + scoreData.getBallsFaced());
//
//		                System.out.println(
//		                        "Not Outs        : "
//		                        + scoreData.getNotOuts());
//		            }
//
//		            if (countryData != null) {
//
//		                System.out.println();
//		                System.out.println(
//		                        "----- BY COUNTRY "
//		                        + currentCountry
//		                        + " -----");
//
//		                System.out.println(
//		                        "Matches         : "
//		                        + countryData.getMatches());
//
//		                System.out.println(
//		                        "Runs            : "
//		                        + countryData.getRuns());
//
//		                System.out.println(
//		                        "Balls           : "
//		                        + countryData.getBallsFaced());
//
//		                System.out.println(
//		                        "Not Outs        : "
//		                        + countryData.getNotOuts());
//
//		                System.out.println(
//		                        "Dismissals      : "
//		                        + countryData.getDismissals());
//		            }
//
//		            System.out.println();
//		            System.out.println(
//		                    "==================================================");
//
//		            System.out.println(
//		                    "[CRICKET STATS] CURRENT MATCH ADDED "
//		                    + "TO CSV DATA IN MEMORY");
//
//		            System.out.println(
//		                    "==================================================");
//		        }
//		    }
//		}
//
//
//		// =====================================================
//		// TEMP1 END
//		// =====================================================
		
		session_match.getMatch().setMatchFileName(selectedMatch);
		session_match = CricketFunctions.populateMatchVariables(CricketFunctions.readOrSaveMatchFile(CricketUtil.READ,
				CricketUtil.SETUP + "," + CricketUtil.MATCH + "," + CricketUtil.EVENT, session_match, false), session_players, 
				session_team, session_ground);
		session_match.getSetup().setMatchFileTimeStamp(new SimpleDateFormat("dd-MM-yyyy HH:mm:ss").format(new Date()));
		MatchStats = CricketFunctions.getAllEvents(session_match,"", session_match.getEventFile().getEvents());

//		// =====================================================
//		// TEMP
//		// =====================================================
//
//		List<MatchAllData> allMatches;
//		try {
//		    allMatches = CricketFunctions.loadArchivedMatches(CricketUtil.CRICKET_DIRECTORY, session_players, session_team, session_ground);
//		} catch (Exception e) {
//		    System.out.println("ERROR loading archived matches for position stats: " + e.getMessage());
//		    allMatches = new ArrayList<MatchAllData>();
//		}
//		allMatches.removeIf(mtch ->
//        mtch == null
//        || mtch.getMatch() == null
//        || mtch.getMatch().getMatchFileName() == null
//        || selectedMatch.equalsIgnoreCase(
//                mtch.getMatch().getMatchFileName()
//        )
//);
//
//System.out.println(
//        "[STATS TEST] Previous matches = "
//        + allMatches.size()
//);
//
//System.out.println(
//        "[STATS TEST] Current match = "
//        + selectedMatch
//);
//		// Current team list
//		List<Team> allTeams = session_team;
//		// Season list is optional in getPlayerCareerBreakdown()
//		List<Season> allSeasons = null;
//		for (Inning inn : session_match.getMatch().getInning()) {
//		    if (inn.getIsCurrentInning() != null && inn.getIsCurrentInning().equalsIgnoreCase(CricketUtil.YES) && inn.getBattingCard() != null) {
//		        for (BattingCard bc : inn.getBattingCard()) {
//		            if (bc.getStatus() != null && bc.getStatus().equalsIgnoreCase(CricketUtil.NOT_OUT)) {
//		                // =====================================================
//		                // CURRENT BATTING POSITION
//		                // =====================================================
//
//		                int currentPosition = bc.getBatterPosition();
//		                if (currentPosition <= 0) {
//		                    currentPosition = inn.getBattingCard().indexOf(bc) + 1;
//		                }
//		                if (currentPosition < 1 || currentPosition > 11) {
//		                    System.out.println("WARNING: Invalid batting position " + currentPosition + " for player " + bc.getPlayerId());
//		                    continue;
//		                }
//
//
//		                // =====================================================
//		                // OVERALL STATISTICS
//		                // DATABASE + CURRENT MATCH
//		                // =====================================================
//
//		                Statistics overallDb = CricketFunctions.getStatsByType(bc.getPlayerId(), session_match.getSetup().getMatchType(),cricketService.getAllStatsType(), cricketService.getAllStats());
//
//		                Statistics overallLive;
//		                if (overallDb != null) {
//		                    overallLive = CricketFunctions.addCurrentMatchToStatistics(overallDb, bc);
//
//		                } else {
//		                    overallLive = new Statistics();
//		                    overallLive.setPlayerID(bc.getPlayerId()
//		                    );
//		                    overallLive = CricketFunctions.addCurrentMatchToStatistics(overallLive, bc);
//		                }
//
//
//		                // =====================================================
//		                // POSITION STATISTICS
//		                // CURRENT MATCH ONLY
//		                //
//		                // We are NOT using HeadToHead here.
//		                // Statistics has no batting-position column.
//		                //
//		                // Therefore the current match is assigned ONLY
//		                // to the position the player is occupying now.
//		                // =====================================================
//
//		                PlayerStatsBucket positionStats = CricketFunctions.getPlayerStatsForPosition(bc.getPlayerId(), currentPosition, allMatches, allTeams, allSeasons);
//		                //positionStats = CricketFunctions.addCurrentMatchToPositionStats(positionStats,bc);
//		                System.out.println();
//		                System.out.println("========== POSITION TEST ==========");
//		                System.out.println("Player ID       : " + bc.getPlayerId());
//		                System.out.println("Position        : " + currentPosition);
//
//		                System.out.println("BEFORE CURRENT MATCH:");
//		                System.out.println("Matches         : " + positionStats.getMatches());
//		                System.out.println("Innings         : " + positionStats.getInnings());
//		                System.out.println("Runs            : " + positionStats.getRuns());
//		                System.out.println("Balls           : " + positionStats.getBalls());
//		                System.out.println("Fours           : " + positionStats.getFours());
//		                System.out.println("Sixes           : " + positionStats.getSixes());
//		                System.out.println("Not Outs        : " + positionStats.getNotOuts());
//
//
//		                // ADD CURRENT MATCH
//		                positionStats =
//		                        CricketFunctions.addCurrentMatchToPositionStats(
//		                                positionStats,
//		                                bc);
//
//
//		                // AFTER CURRENT MATCH
//		                System.out.println();
//		                System.out.println("AFTER CURRENT MATCH:");
//		                System.out.println("Matches         : " + positionStats.getMatches());
//		                System.out.println("Innings         : " + positionStats.getInnings());
//		                System.out.println("Runs            : " + positionStats.getRuns());
//		                System.out.println("Balls           : " + positionStats.getBalls());
//		                System.out.println("Fours           : " + positionStats.getFours());
//		                System.out.println("Sixes           : " + positionStats.getSixes());
//		                System.out.println("Not Outs        : " + positionStats.getNotOuts());
//
//		                System.out.println("=================================");
//
//
//		                // =====================================================
//		                // DISPLAY / DEBUG
//		                // =====================================================
//
//		                String playerName = bc.getPlayer() != null ? bc.getPlayer().getFull_name() : "ID=" + bc.getPlayerId();
//		                System.out.println("\n========== AT CREASE: " + playerName + " - currently batting at position " + currentPosition + " ==========");
//
//
//		                // =====================================================
//		                // OVERALL OUTPUT
//		                // =====================================================
//
//		                System.out.println("OVERALL : " + "matches=" + overallLive.getMatches() + " innings=" + overallLive.getInnings() + " runs=" + overallLive.getRuns()
//		                + " balls=" + overallLive.getBallsFaced() + " 100s=" + overallLive.getHundreds() + " 50s=" + overallLive.getFifties() + " 4s=" + overallLive.getFours()
//		                        + " 6s=" + overallLive.getSixes());
//		            }
//		        }
//		    }
//		}
//		
//		// =====================================================
//		// TEMP
//		// =====================================================
			
		model.addAttribute("session_selected_page", session_selected_page);
		model.addAttribute("session_match", session_match);
		model.addAttribute("session_selected_broadcaster", session_selected_broadcaster);
		model.addAttribute("session_selected_speed", session_selected_speed);
		model.addAttribute("session_selected_review", session_selected_review);
		model.addAttribute("session_selected_client", session_selected_client);
		model.addAttribute("session_client_logo", getClientLogoFile(session_selected_client));
		switch(session_selected_page) {
		case "fruit":
			return "fruit";
		case "teams":
			return "teams";
		case "ident":
			return "ident";
		case "testfruit":
		    return "testfruit";
		}
		return null;
	}
	@RequestMapping(value = {"processCricketProcedures.html"}, method={RequestMethod.GET,RequestMethod.POST})
	public @ResponseBody String processCricketProcedures(
			@RequestParam(value = "whatToProcess", required = false, defaultValue = "") String whatToProcess,
			@RequestParam(value = "valueToProcess", required = false, defaultValue = "") String valueToProcess)
					throws Exception
	{
		switch (whatToProcess.toUpperCase()) {
		case "CHECK-NUMBER-INNINGS":
			session_match = CricketFunctions.populateMatchVariables(
				CricketFunctions.readOrSaveMatchFile(CricketUtil.READ,CricketUtil.SETUP + "," + CricketUtil.MATCH + ","
				+ CricketUtil.EVENT, session_match, false), session_players, session_team, session_ground);
			return objectMapper.writeValueAsString(session_match);
		case "READ-MATCH-AND-POPULATE":
			match_file_change = false;
			long currentMatchTimeStamp = new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.MATCHES_DIRECTORY
					+ session_match.getMatch().getMatchFileName()).lastModified();
			long currentEventTimeStamp = new File(CricketUtil.CRICKET_DIRECTORY+ CricketUtil.EVENT_DIRECTORY
					+ session_match.getMatch().getMatchFileName()).lastModified();
			if(last_match_time_stamp != currentMatchTimeStamp || last_event_time_stamp != currentEventTimeStamp) {
				session_match = CricketFunctions.populateMatchVariables(CricketFunctions.readOrSaveMatchFile(CricketUtil.READ,
								CricketUtil.SETUP + "," + CricketUtil.MATCH + "," + CricketUtil.EVENT,session_match,false),
								session_players, session_team, session_ground);
				for (Inning inning : session_match.getMatch().getInning()) {
				    if (inning.getBattingCard() != null) {
				        Collections.sort(inning.getBattingCard());
				    }
				}
				MatchStats = CricketFunctions.getAllEvents(session_match,"", session_match.getEventFile().getEvents());
				match_file_change = true;
			}
			
			if(match_file_change == true) {
				last_match_time_stamp = new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.MATCHES_DIRECTORY
						+ session_match.getMatch().getMatchFileName()).lastModified();
				last_setup_time_stamp = new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.SETUP_DIRECTORY
						+ session_match.getMatch().getMatchFileName()).lastModified();
				last_event_time_stamp = new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.EVENT_DIRECTORY
						+ session_match.getMatch().getMatchFileName()).lastModified();
			}			
			Review reviewRemaining = CricketFunctions.getReviewRemaining(session_match);			
			for(Inning inn : session_match.getMatch().getInning()){
				Map<String, String> phaseStats = inn.getStats();
				if (phaseStats == null) {
				    phaseStats = new HashMap<String, String>();
				}			
				// impact player
				if (session_match.getEventFile() != null &&  session_match.getEventFile().getEvents() != null) {
				    List<Player> impactPlayers = new ArrayList<Player>();
				    if (session_match.getSetup() != null) {
				        if (session_match.getSetup().getHomeSquad() != null) {
				            impactPlayers.addAll(session_match.getSetup().getHomeSquad());
				        }
				        if (session_match.getSetup().getHomeOtherSquad() != null) {
				            impactPlayers.addAll(session_match.getSetup().getHomeOtherSquad());
				        }
				        if (session_match.getSetup().getHomeSubstitutes() != null) {
				            impactPlayers.addAll(session_match.getSetup().getHomeSubstitutes());
				        }
				        if (session_match.getSetup().getAwaySquad() != null) {
				            impactPlayers.addAll(session_match.getSetup().getAwaySquad());
				        }
				        if (session_match.getSetup().getAwayOtherSquad() != null) {
				            impactPlayers.addAll(session_match.getSetup().getAwayOtherSquad());
				        }
				        if (session_match.getSetup().getAwaySubstitutes() != null) {
				            impactPlayers.addAll(session_match.getSetup().getAwaySubstitutes());
				        }
				    }
				    if (inn.getBattingCard() != null) {
				        for (BattingCard bc : inn.getBattingCard()) {
				            if (bc != null && bc.getPlayer() != null) {
				                impactPlayers.add(bc.getPlayer());
				            }
				        }
				    }
				    Map<Integer, Player> uniqueImpactPlayers = new HashMap<Integer, Player>();
				    for (Player p : impactPlayers) {
				        if (p != null) {
				            uniqueImpactPlayers.put(p.getPlayerId(), p);
				        }
				    }
				    for (Player p : uniqueImpactPlayers.values()) {
				        String impactStatus = CricketFunctions.checkBatAndBallImpactInOutPlayer(session_match.getEventFile().getEvents(),p.getPlayerId());
				        if (impactStatus != null && !impactStatus.trim().isEmpty() && !"NONE".equalsIgnoreCase(impactStatus)) {
				            phaseStats.put("IMPACT_STATUS_" + p.getPlayerId(),impactStatus
				            );
				        }
				    }
				}
				
				// retired hurt
				for (BattingCard bc : inn.getBattingCard()) {
				    if (bc == null) {
				        continue;
				    }
				    String uiStatus = "";
				    String status = bc.getStatus();
				    String howOut = bc.getHowOut();
				    if (status != null &&  status.equalsIgnoreCase(CricketUtil.OUT)) {
				        if (bc.getHowOutText() != null && !bc.getHowOutText().trim().isEmpty()) {
				            uiStatus = bc.getHowOutText().toUpperCase();
				        } else if (howOut != null && !howOut.trim().isEmpty()) {
				            uiStatus = howOut.replace("_", " ").toUpperCase();
				        } else {
				            uiStatus = "OUT";
				        }
				    }
				    else if (status != null && status.equalsIgnoreCase(CricketUtil.NOT_OUT)) {
				        uiStatus = "NOT OUT";
				    }
				    else if (howOut != null &&  howOut.equalsIgnoreCase(CricketUtil.RETIRED_HURT)) {
				        uiStatus = "RETIRED HURT";
				    }
				    else {
				        String concussionStatus = CricketFunctions.checkBatAndBallImpactInOutPlayer( session_match, bc.getPlayerId() );
				        if ("CON_OUT".equalsIgnoreCase(concussionStatus)) {
				            uiStatus = "CONCUSSED";
				        } else if (howOut != null && howOut.equalsIgnoreCase(CricketUtil.CONCUSSED)) {
				            uiStatus = "CONCUSSED";
				        } else {
				            uiStatus = "TO BAT";
				        }
				    }
				    phaseStats.put("BATSMAN_UI_STATUS_" + bc.getPlayerId(),uiStatus);
				}
				phaseStats.put("FOLLOW_ON_TEAM_ID", String.valueOf(getFollowOnTeamId(session_match)));
				inn.setStats(phaseStats);
				
				// phase wise score
				
				// phase wise score
				if (inn.getInningNumber() == 1) {
				    phaseStats.put("PHASE1",MatchStats.getHomeFirstPowerPlay().getTotalRuns()
				        + "-" + MatchStats.getHomeFirstPowerPlay().getTotalWickets());
				    phaseStats.put("PHASE2", MatchStats.getHomeSecondPowerPlay().getTotalRuns()
				        + "-" +MatchStats.getHomeSecondPowerPlay().getTotalWickets());
				    phaseStats.put("PHASE3",MatchStats.getHomeThirdPowerPlay().getTotalRuns()
				        + "-" +MatchStats.getHomeThirdPowerPlay().getTotalWickets());

				} else if (inn.getInningNumber() == 2) {
				    phaseStats.put("PHASE1",MatchStats.getAwayFirstPowerPlay().getTotalRuns()
				        + "-" +MatchStats.getAwayFirstPowerPlay().getTotalWickets());
				    phaseStats.put("PHASE2", MatchStats.getAwaySecondPowerPlay().getTotalRuns()
				        + "-" +MatchStats.getAwaySecondPowerPlay().getTotalWickets());
				    phaseStats.put("PHASE3",MatchStats.getAwayThirdPowerPlay().getTotalRuns()
				        + "-" +MatchStats.getAwayThirdPowerPlay().getTotalWickets());
				}
				inn.setStats(phaseStats);
				
				if(inn.getIsCurrentInning().equalsIgnoreCase(CricketUtil.YES)) {
					Map<String, String> stats = inn.getStats();
					if(stats == null){
						stats = new HashMap<String,String>();
					}
					// =====================================================
					// LAST-BALL SPEED
					// Show speed only for 6 seconds after SPEED.txt changes
					// =====================================================
					if ("without_speed".equalsIgnoreCase(session_selected_speed)) {
					    stats.put("SPEED", "-");
					} else {
					    try {
					        File speedFile = new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.SPEED_DIRECTORY + "SPEED.txt");
					        if (speedFile.exists()) {
					            long currentSpeedFileTimeStamp = speedFile.lastModified();

					            // =================================================
					            // SPEED FILE MODIFIED
					            // =================================================
					            if (currentSpeedFileTimeStamp != lastSpeedFileTimeStamp) {
					                lastSpeedFileTimeStamp = currentSpeedFileTimeStamp;
					                String newSpeed = "";
					                try (BufferedReader br = new BufferedReader(new FileReader(speedFile))) {
					                    newSpeed = br.readLine();
					                }
					                // =================================================
					                // NEW SPEED FOUND
					                // =================================================
					                if (newSpeed != null  && !newSpeed.trim().isEmpty()) {
					                    currentSpeed = newSpeed.trim();
					                    // Show this speed for 6 seconds
					                    speedDisplayUntil = System.currentTimeMillis() + 6000;
					                } else {
					                    currentSpeed = "-";
					                    speedDisplayUntil = 0;
					                }
					            }
					            // =================================================
					            // CHECK 6 SECOND WINDOW
					            // =================================================
					            if (System.currentTimeMillis() < speedDisplayUntil) {
					                stats.put("SPEED", currentSpeed);
					            } else {
					                stats.put("SPEED", "-");
					            }
					        } else {
					            stats.put("SPEED", "-");
					        }
					    } catch (Exception ex) {
					        System.out.println("Unable to read last ball speed: "+ ex.getMessage());
					        stats.put("SPEED", "-");
					    }
					}					
					stats.put(CricketUtil.OVER + inn.getInningNumber(), CricketFunctions.OverBalls(inn.getTotalOvers(), inn.getTotalBalls()));
					
					// NEW BALL DUE
					int newBallCycleOvers;
					if(session_match.getMatch().getMatchFinishTime() != null && session_match.getMatch().getMatchFinishTime().getNew_ball_over() != null) {
						newBallCycleOvers = Integer.valueOf(session_match.getMatch().getMatchFinishTime().getNew_ball_over());
					} else {
						newBallCycleOvers = 80;
					}

					int ballsBowledInInnings = 0;
//					if(session_match.getMatch().getDaysSessions() != null) {
//						for(DaySession session : session_match.getMatch().getDaysSessions()) {
//							if(session != null) {
//								ballsBowledInInnings += session.getTotalBalls();
//							}
//						}
//					}
					ballsBowledInInnings = ((inn.getTotalOvers() * 6) + inn.getTotalBalls()) ;

					int ballsPerCycle = newBallCycleOvers * 6;
					int remainBallsForNewBall = ballsPerCycle - ballsBowledInInnings;
					stats.put("NEW_BALL_DUE", CricketFunctions.OverBalls(0, remainBallsForNewBall));
					
					if(inn.getRunRate() != null && !inn.getRunRate().trim().isEmpty()) {
					    try {
					        stats.put("PS", String.join(",", CricketFunctions.projectedScore(session_match)));
					    } catch (Exception ex) {
					        System.out.println("Unable to calculate projected score: " + ex.getMessage());
					    }
					}
						
					for(BattingCard bc : inn.getBattingCard()) {
						if(CricketUtil.NOT_OUT.equalsIgnoreCase(bc.getStatus()) && CricketUtil.YES.equalsIgnoreCase(bc.getOnStrike())) {
							stats.put("BATSMAN1DOTS",  CricketFunctions.getScoreTypeData(CricketUtil.BATSMAN,session_match, inn.getInningNumber(), bc.getPlayerId(),",",
									session_match.getEventFile().getEvents()));
						}
						if(CricketUtil.NOT_OUT.equalsIgnoreCase(bc.getStatus()) && !CricketUtil.YES.equalsIgnoreCase(bc.getOnStrike())) {
							stats.put("BATSMAN2DOTS",  CricketFunctions.getScoreTypeData(CricketUtil.BATSMAN,session_match, inn.getInningNumber(), bc.getPlayerId(),",",
									session_match.getEventFile().getEvents()));
						}
						if(inn.getFallsOfWickets() != null) {
							if(inn.getFallsOfWickets().size() >=0) {
								if(inn.getFallsOfWickets().get(inn.getFallsOfWickets().size() -1).getFowPlayerID() == bc.getPlayerId()) {
									stats.put("BATSMAN_OUT",  CricketFunctions.getScoreTypeData(CricketUtil.BATSMAN,session_match, inn.getInningNumber(), bc.getPlayerId(),",",
											session_match.getEventFile().getEvents()));
								}
							}
						}
					}
					//stats.put(CricketUtil.BOUNDARY, CricketFunctions.lastFewOversData(CricketUtil.BOUNDARY, session_match.getEventFile().getEvents(),inn.getInningNumber()));
					//stats.put(CricketUtil.PLURAL,CricketFunctions.Plural(inn.getTotalOvers()));
					if (inn.getBowlingCard() != null) {
					    stats.put("PREVIOUS_BOWLER", CricketFunctions.previousBowler(session_match,session_match.getEventFile().getEvents()));
					    stats.put("OTHER_BOWLER", CricketFunctions.otherBowler(session_match,session_match.getEventFile().getEvents()));
					} else {
					    stats.put("PREVIOUS_BOWLER", "");
					    stats.put("OTHER_BOWLER", "");
					}
					stats.put(CricketUtil.POWERPLAY, CricketFunctions.processPowerPlay(CricketUtil.MINI,session_match));
					stats.put(CricketUtil.BOUNDARY, String.valueOf(MatchStats.getBallsSinceLastBoundary()));
					stats.put(CricketUtil.TOSS, CricketFunctions.generateTossResult(session_match,CricketUtil.SHORT, "", CricketUtil.SHORT, ""));
					int currentBowlerPlayerId = 0;
					if(inn.getBowlingCard() != null) {
						for(BowlingCard boc : inn.getBowlingCard()) {
							if(boc.getStatus().equalsIgnoreCase(CricketUtil.CURRENT + CricketUtil.BOWLER)
									|| boc.getStatus().equalsIgnoreCase(CricketUtil.LAST + CricketUtil.BOWLER)) {
								currentBowlerPlayerId = boc.getPlayerId();
							}
						}
						// Ball-by-ball CSV for the current/last over -> "OVER" key
						//String overText = CricketFunctions.getEventsText(CricketUtil.OVER, currentBowlerPlayerId, ",", session_match.getEventFile().getEvents(), 0).replace("BOUNDARY", "");
						// "runs-ballcount-wickets" -> formatted "X RUNS & Y WICKETS" text -> "ThisOver" key
						
						String overText = String.join(",", new ArrayList<>(Arrays.asList(IndexController.MatchStats.getOverData().getThisOverTxt().split(",")))
						        .stream().map(s -> s.replace("WIDE", "WD").replace("NO_BALL", "NB").replace("LEG_BYE", "LB").replace("BYE", "B")
						                .replace("PENALTY", "PN").replace("PENALTY_Y", "PN").replace("PENALTY_N", "PN").replace("LOG_WICKET", "W").replace("WICKET", "W").replace("BOUNDARY", ""))
						        		.collect(Collectors.collectingAndThen(Collectors.toList(),list -> {Collections.reverse(list);
						                    return list; })).toArray(new String[0]));
						
						String[] thisOverParts = CricketFunctions.processThisOverRunsCount(currentBowlerPlayerId, session_match.getEventFile().getEvents()).split("-");
						int thisOverRuns = Integer.parseInt(thisOverParts[0]);
						int thisOverWickets = Integer.parseInt(thisOverParts[2]);
						String thisOverText = thisOverRuns + " RUN" + CricketFunctions.Plural(thisOverRuns)
								+ (thisOverWickets > 0 ? " & " + thisOverWickets + " WICKET" + CricketFunctions.Plural(thisOverWickets) : "");
						stats.put(CricketUtil.OVER, overText);
						stats.put("ThisOver", thisOverText);
						// Last 30 balls summary -> "LAST_30_BALLS" key
						int ballsBowled = (inn.getTotalOvers() * 6) + inn.getTotalBalls();
						int lastBallsCount = ballsBowled < 30 ? ballsBowled : 30;
						String[] last30Parts = CricketFunctions.getlastthirtyballsdata(session_match, ",", session_match.getEventFile().getEvents(), lastBallsCount).split(",");
						int last30Runs = Integer.parseInt(last30Parts[0]);
						int last30Wickets = Integer.parseInt(last30Parts[1]);
						String last30Text = "LAST " + lastBallsCount + " BALLS: " + last30Runs + " RUN" + CricketFunctions.Plural(last30Runs)
							+ " & " + last30Wickets + " WICKET" + CricketFunctions.Plural(last30Wickets);
						stats.put("LAST_30_BALLS", last30Text);
					}
				}
			
			Map<String, String> stats = inn.getStats();
			if(stats == null){
				stats = new HashMap<String,String>();
			}

			stats.put("TEAM_FOURS", String.valueOf(inn.getTotalFours()));
			stats.put("TEAM_SIXES", String.valueOf(inn.getTotalSixes()));
			stats.put("TEAM_DOTS", String.valueOf(Functions.countDotBalls(inn.getInningNumber(), session_match.getEventFile().getEvents())));
			
			// =====================================================
			// REVIEWS
			// =====================================================
			if ("without_review".equalsIgnoreCase(session_selected_review)) {
			    // Reviews disabled from Initialise screen
			    stats.put("REVIEWS", "-");
			} else {
			    // Reviews enabled - existing logic
			    if(inn.getBattingTeamId() == session_match.getSetup().getHomeTeamId()) {
			        stats.put("REVIEWS",reviewRemaining.getReviewStatus().split(",")[0]);
			    } else if(inn.getBattingTeamId() == session_match.getSetup().getAwayTeamId()) {
			        stats.put("REVIEWS", reviewRemaining.getReviewStatus().split(",")[1]);
			    }
			}
			
			if(inn.getInningNumber() == 1){
				stats.put("TEAM_ATSTAGE",inn.getTotalRuns() + "-" + inn.getTotalWickets());
				// --- DLS/VJD: revised overs for a rain-affected 1st innings (mirrors NewFruitOutput's
				//     DOAD_FRUIT.java "tRevisedOvers" block); uses Setup.reducedOvers set by the setup screen ---
				if(session_match.getSetup().getReducedOvers() != null && !session_match.getSetup().getReducedOvers().isEmpty()){
					stats.put("REVISED_OVERS", "(" + session_match.getSetup().getReducedOvers() + ")");
				} else {
					stats.put("REVISED_OVERS", "");
				}
			} else if(inn.getInningNumber() == 2 || inn.getInningNumber() == 3 || inn.getInningNumber() == 4){
				
				if(inn.getIsCurrentInning().equalsIgnoreCase(CricketUtil.YES) && inn.getInningNumber() >= 2){
				    String equation = CricketFunctions.GenerateMatchSummaryStatus(inn.getInningNumber(),
				            session_match, CricketUtil.FULL, "", "", false).getTargetOrResult().toUpperCase();

				    if(equation.contains("MATCH TIED")
				            && (session_match.getSetup().getMatchType().equalsIgnoreCase(CricketUtil.TEST)
				                || session_match.getSetup().getMatchType().equalsIgnoreCase(CricketUtil.FC))) {
				        equation = equation.replace("MATCH TIED", "MATCH DRAW");
				    }

				    stats.put("EQUATION", equation);
				    if((inn.getInningNumber() == 3 || inn.getInningNumber() == 4)
				            && (session_match.getSetup().getMatchType().equalsIgnoreCase(CricketUtil.TEST)
				                || session_match.getSetup().getMatchType().equalsIgnoreCase(CricketUtil.FC))) {
				        try {
				            String bowlingEquation = CricketFunctions.GenerateBowlingTeamEquation(session_match,
				            		CricketUtil.FULL, "", "", false, true, inn.getInningNumber()).getTargetOrResult().toUpperCase();
				            if(bowlingEquation.contains("MATCH TIED")) {
				                bowlingEquation = bowlingEquation.replace("MATCH TIED", "MATCH DRAW");
				            }
				            stats.put("EQUATION_BOWLING", bowlingEquation);
				        } catch (Exception ex) {
				            System.out.println("Unable to calculate bowling team equation: " + ex.getMessage());
				        }
				    }
				}

				switch(session_match.getSetup().getMatchType()) {
				case CricketUtil.DT20: case CricketUtil.IT20: case CricketUtil.ODI: case CricketUtil.OD:
					stats.put("TEAM_ATSTAGE",inn.getTotalRuns() + "-" + inn.getTotalWickets());
					if(inn.getIsCurrentInning().equalsIgnoreCase(CricketUtil.YES)){
						String opponentAtStage = CricketFunctions.compareInningData(session_match,"-",1,session_match.getEventFile().getEvents());
						if(opponentAtStage != null && !opponentAtStage.trim().isEmpty()){
							stats.put("OPP_ATSTAGE", opponentAtStage);
						} else {
							stats.put("OPP_ATSTAGE", "-");
						}
					} else {
						stats.put("OPP_ATSTAGE", "-");
					}
					
					// --- DLS/VJD: revised target overs + DLS/VJD-adjusted target
					if(session_match.getSetup().getTargetOvers() != null && !session_match.getSetup().getTargetOvers().isEmpty()){
						stats.put("REVISED_OVERS", (session_match.getSetup().getTargetType() != null && !session_match.getSetup().getTargetType().isEmpty()
							? session_match.getSetup().getTargetType().trim().toUpperCase() + " " : "") + "(" + session_match.getSetup().getTargetOvers() + ")");
					} else {
						stats.put("REVISED_OVERS", "");
					}
					if(session_match.getSetup().getTargetType() != null && !session_match.getSetup().getTargetType().isEmpty()){
						stats.put("DLS_APPLIED", "1");
						stats.put("DLS_TYPE", session_match.getSetup().getTargetType().trim().toUpperCase());
					} else {
						stats.put("DLS_APPLIED", "0");
						stats.put("DLS_TYPE", "");
					}
					com.cricket.model.TargetData dlsTargetData = CricketFunctions.GetTargetData(session_match);
					stats.put("TARGET_RUNS", String.valueOf(dlsTargetData.getTargetRuns()));
					stats.put("NEED_RUNS", String.valueOf(dlsTargetData.getRemaningRuns()));
					stats.put("NEED_BALLS", String.valueOf(dlsTargetData.getRemaningBall()));
					stats.put("RRR", CricketFunctions.generateRunRate(dlsTargetData.getRemaningRuns(), 0, dlsTargetData.getRemaningBall(), 2, session_match));
					break;
				}	
			}
			Inning oppInningForStage = Functions.findOpponentInning(session_match,inn);
			if(oppInningForStage != null){
				stats.put("OPP_FOURS",String.valueOf(oppInningForStage.getTotalFours()));
				stats.put("OPP_SIXES",String.valueOf(oppInningForStage.getTotalSixes()));
				stats.put("OPP_DOTS",String.valueOf(oppInningForStage.getDots()));
				if ("without_review".equalsIgnoreCase(session_selected_review)) {
				    stats.put("OPP_REVIEWS", "-");
				} else {
				    stats.put("OPP_REVIEWS", String.valueOf(Functions.countReviewsForTeam(oppInningForStage.getReviews(),oppInningForStage.getBattingTeamId()
				            )
				        )
				    );
				}
			}

			inn.setStats(stats);
			}			
			return objectMapper.writeValueAsString(session_match);
		default:
			return objectMapper.writeValueAsString(session_match);
		}
	}
}