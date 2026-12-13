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
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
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
import com.cricket.model.Event;
import com.cricket.model.EventFile;
import com.cricket.model.Ground;
import com.cricket.model.Inning;
import com.cricket.model.Match;
import com.cricket.model.MatchStats;
import com.cricket.model.MatchAllData;
import com.cricket.model.Player;
import com.cricket.model.Review;
import com.cricket.model.Setup;
import com.cricket.model.Team;
import com.cricket.service.CricketService;
import com.cricket.util.CricketFunctions;
import com.cricket.util.CricketUtil;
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
	public static String bowlerId = "";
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
		if (!isTestFormat(matchType)) {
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
	@RequestMapping(value = {"/change_to_teams","change_to_ident","change_to_fruit","/change_to_testfruit","/change_to_isplfruit"}, method={RequestMethod.GET,RequestMethod.POST})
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
	    }else if (request.getRequestURI().contains("change_to_isplfruit")) {
	        session_selected_page = "isplfruit";
	        model.addAttribute("session_selected_page", session_selected_page);
	        model.addAttribute("session_match", session_match);
	        model.addAttribute("session_client_logo", getClientLogoFile(session_selected_client));
	        return "isplfruit";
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
		
		session_match.getMatch().setMatchFileName(selectedMatch);
		session_match = CricketFunctions.populateMatchVariables(CricketFunctions.readOrSaveMatchFile(CricketUtil.READ,
				CricketUtil.SETUP + "," + CricketUtil.MATCH + "," + CricketUtil.EVENT, session_match, false), session_players, 
				session_team, session_ground);
		session_match.getSetup().setMatchFileTimeStamp(new SimpleDateFormat("dd-MM-yyyy HH:mm:ss").format(new Date()));
		MatchStats = CricketFunctions.getAllEvents(session_match,"", session_match.getEventFile().getEvents());
			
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
		case "isplfruit": 	
			return "isplfruit";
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
					
					// LAST-BALL SPEED
					if ("without_speed".equalsIgnoreCase(session_selected_speed)) {
					    stats.put("SPEED", "-");
					} else {
					    try {
					        File speedFile = new File(CricketUtil.CRICKET_DIRECTORY + CricketUtil.SPEED_DIRECTORY + "SPEED.txt");
					        if (speedFile.exists()) {
					            long currentSpeedFileTimeStamp = speedFile.lastModified();

					            if (currentSpeedFileTimeStamp != lastSpeedFileTimeStamp) {
					                lastSpeedFileTimeStamp = currentSpeedFileTimeStamp;
					                String newSpeed = "";
					                try (BufferedReader br = new BufferedReader(new FileReader(speedFile))) {
					                    newSpeed = br.readLine();
					                }
					                if (newSpeed != null  && !newSpeed.trim().isEmpty()) {
					                    currentSpeed = newSpeed.trim();
					                    // Show this speed for 6 seconds
					                    speedDisplayUntil = System.currentTimeMillis() + 20000;
					                } else {
					                    currentSpeed = "-";
					                    speedDisplayUntil = 0;
					                }
					            }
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
							if(inn.getFallsOfWickets().size() > 0) {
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
					    if (CricketUtil.ISPL.equalsIgnoreCase(session_match.getSetup().getSpecialMatchRules())) {
					    int otherMainId = 0;
					    for (BowlingCard boc : inn.getBowlingCard()) {
					        if (boc.getStatus().equalsIgnoreCase(CricketUtil.CURRENT + CricketUtil.BOWLER)
					                || boc.getStatus().equalsIgnoreCase(CricketUtil.LAST + CricketUtil.BOWLER)) {
					            otherMainId = boc.getPlayerId();
					        }
					    }
					    List<Event> otherEvents = session_match.getEventFile().getEvents();
					    int otherEnd = otherEvents.size();
					    while (otherEnd > 0) {
					        Event e = otherEvents.get(otherEnd - 1);
					        if (e.getEventInningNumber() == inn.getInningNumber() && e.getEventType().equalsIgnoreCase(CricketUtil.END_OVER)
					                && e.getEventBowlerNo() != otherMainId) break;
					        otherEnd--;
					    }
					    stats.put("OTHER_BOWLER", CricketFunctions.previousBowler(session_match, otherEvents.subList(0, otherEnd)));
					    } else {
					        stats.put("OTHER_BOWLER", CricketFunctions.otherBowler(session_match, session_match.getEventFile().getEvents()));
					    }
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
						if ("without_ThisOver_speed".equalsIgnoreCase(session_selected_speed) || "without_speed".equalsIgnoreCase(session_selected_speed)) {
						    stats.put("ThisOverSpeeds", "");
						} else {
						    stats.put("ThisOverSpeeds", MatchStats.getThisOverSpeeds() == null ? "" : String.join(",", MatchStats.getThisOverSpeeds()));
						}
						// Last 30 balls summary -> "LAST_30_BALLS" key
						int ballsBowled = (inn.getTotalOvers() * 6) + inn.getTotalBalls();
						int lastBallsCount = ballsBowled < 30 ? ballsBowled : 30;
						List<Event> nines = new ArrayList<Event>();
						for (Event e : session_match.getEventFile().getEvents()) {
						    if (e.getEventType().equalsIgnoreCase(CricketUtil.NINE)) {
						        nines.add(e);
						        e.setEventType(CricketUtil.SIX);   // temporary, its runs stay 9
						    }
						}
						String[] last30Parts = CricketFunctions.getlastthirtyballsdata(session_match, ",", session_match.getEventFile().getEvents(), lastBallsCount).split(",");
						nines.forEach(e -> e.setEventType(CricketUtil.NINE));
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
			stats.put("TEAM_NINES", String.valueOf(inn.getTotalNines()));
			stats.put("TEAM_DOTS", String.valueOf(Functions.countDotBalls(inn.getInningNumber(), session_match.getEventFile().getEvents())));
			
			//ISPL 
			if (session_match.getSetup().getSpecialMatchRules() != null
			        && session_match.getSetup().getSpecialMatchRules().equalsIgnoreCase(CricketUtil.ISPL)
			        && session_match.getEventFile() != null && session_match.getEventFile().getEvents() != null) {
			    try {
			    	Map<Event, String> byes = new HashMap<Event, String>();
			    	for (Event e : session_match.getEventFile().getEvents()) {
			    	    if (e.getEventType().equalsIgnoreCase(CricketUtil.BYE) || e.getEventType().equalsIgnoreCase(CricketUtil.LEG_BYE)) {
			    	        byes.put(e, e.getEventType());
			    	        e.setEventType(CricketUtil.ONE);   // temporary, so the runs are counted
			    	    }
			    	}
			    	try {
			    	    stats.put("DOUBLE_TROUBLE", String.join("|", CricketFunctions.getChallengeRunsDetails(
			    	            inn.getInningNumber(), session_match.getEventFile().getEvents(), session_match)));
			    	} finally {
			    	    byes.forEach((e, type) -> e.setEventType(type));   // always put the original type back
			    	}
			    	Map<Event, Integer> anyByes = new HashMap<Event, Integer>();
			    	for (Event e : session_match.getEventFile().getEvents()) {
			    	    if (CricketUtil.LOG_ANY_BALL.equalsIgnoreCase(e.getEventType())
			    	            && (CricketUtil.BYE.equalsIgnoreCase(e.getEventSubExtra())
			    	                    || CricketUtil.LEG_BYE.equalsIgnoreCase(e.getEventSubExtra()))) {
			    	        anyByes.put(e, e.getEventSubExtraRuns());
			    	        e.setEventSubExtraRuns(0);   // temporary, byes are not the bowler's runs
			    	    }
			    	}
			    	try {
			    	    stats.put("ISPL_BALL", String.join("|", CricketFunctions.getTapeBalldetails(
			    	            inn.getInningNumber(), session_match.getEventFile().getEvents(), session_match)));
			    	} finally {
			    	    anyByes.forEach((e, runs) -> e.setEventSubExtraRuns(runs));
			    	}

			        int isplBowlerId = 0;
			        if (inn.getBowlingCard() != null) {
			            for (BowlingCard boc : inn.getBowlingCard()) {
			                if (boc.getStatus().equalsIgnoreCase(CricketUtil.CURRENT + CricketUtil.BOWLER) || boc.getStatus().equalsIgnoreCase(CricketUtil.LAST + CricketUtil.BOWLER)) {
			                    isplBowlerId = boc.getPlayerId();
			                }
			            }
			        }
			        List<Event> scoreEvents = session_match.getEventFile().getEvents();
			        int scoreEnd = scoreEvents.size();
			        for (int i = scoreEvents.size() - 1; i >= 0; i--) {
			            Event e = scoreEvents.get(i);
			            if (e.getEventInningNumber() != inn.getInningNumber()) continue;
			            if (e.getEventType().equalsIgnoreCase(CricketUtil.END_OVER)) { scoreEnd = i + 1; break; }
			            if (e.getEventType().equalsIgnoreCase(CricketUtil.CHANGE_BOWLER)) break;
			        }
			        stats.put("TEAM_SCORE", CricketFunctions.getTeamScoreAddBonusRuns(scoreEvents.subList(0, scoreEnd), inn, isplBowlerId, "-", false));
			    } catch (Exception ex) {
			        ex.printStackTrace();
			        stats.put("DOUBLE_TROUBLE", "");
			        stats.put("ISPL_BALL", "");
			    }
			}
			
			// REVIEWS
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
				            && (isTestFormat(session_match.getSetup().getMatchType())
				                || session_match.getSetup().getMatchType().equalsIgnoreCase(CricketUtil.FC))) {
				        equation = equation.replace("MATCH TIED", "MATCH DRAW");
				    }

				    stats.put("EQUATION", equation);
				    if((inn.getInningNumber() == 3 || inn.getInningNumber() == 4)
				            && (isTestFormat(session_match.getSetup().getMatchType())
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
				case CricketUtil.DT20: case CricketUtil.IT20: case CricketUtil.ODI: case CricketUtil.OD: case CricketUtil.D10:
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
			// ISPL: "at this stage" must include Double Trouble bonus runs
			if (CricketUtil.ISPL.equalsIgnoreCase(session_match.getSetup().getSpecialMatchRules())
			        && stats.get("TEAM_SCORE") != null && !stats.get("TEAM_SCORE").isEmpty()) {
			    stats.put("TEAM_ATSTAGE", stats.get("TEAM_SCORE"));   // "runs-wickets" with bonus
			}
			Inning oppInningForStage = Functions.findOpponentInning(session_match,inn);
			if(oppInningForStage != null){
				stats.put("OPP_FOURS",String.valueOf(oppInningForStage.getTotalFours()));
				stats.put("OPP_SIXES",String.valueOf(oppInningForStage.getTotalSixes()));
				stats.put("OPP_NINES",String.valueOf(oppInningForStage.getTotalNines()));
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
	
	private static boolean isTestFormat(String matchType) {
	    return matchType != null
	            && (matchType.equalsIgnoreCase(CricketUtil.TEST)
	             || matchType.equalsIgnoreCase(CricketUtil.T20_TEST));
	}
}