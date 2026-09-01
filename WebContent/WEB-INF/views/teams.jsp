<%@ page language="java" contentType="text/html; charset=ISO-8859-1" pageEncoding="ISO-8859-1"%>
<%@ taglib prefix="c" uri="jakarta.tags.core"%>
<%@ taglib prefix="form" uri="http://www.springframework.org/tags/form"%>
<!DOCTYPE html>
<html>
<head>

  <meta charset="utf-8" name="viewport" content="width=device-width, initial-scale=1">
  <title>Output Screen</title>
	
<script src="<c:url value='/webjars/jquery/3.6.0/jquery.min.js'/>"></script>
<script src="<c:url value='/webjars/bootstrap/5.1.3/js/bootstrap.bundle.min.js'/>"></script>
<script src="<c:url value='/resources/javascript/index.js'/>"></script>

<link rel="stylesheet" href="<c:url value='/webjars/bootstrap/5.1.3/css/bootstrap.min.css'/>">
<link rel="stylesheet" href="<c:url value='/webjars/font-awesome/6.0.0/css/all.min.css'/>">
	
  <script type="text/javascript">
	  $(document).on("keydown", function(e){
		  processUserSelectionData('LOGGER_FORM_KEYPRESS',e.which);
	  });
  	setInterval(() => {
  		processCricketProcedures('READ-MATCH-AND-POPULATE');		
	}, 1000);
  </script>
	
</head>
<body>
<form:form name="teams_form" autocomplete="off" action="change_to_teams" method="POST" >
<div class="content py-8" style="background-color: #EAE8FF; color: #2E008B">
	<div class="row ; text-nowrap" style="height:100% width: 100% ;">
	 <div class="col-xl">
       <span class="anchor"></span>
          <div class="card-body">
			  <div id="fruit_teams_div" class="form-group row row-bottom-margin ml-2 " style="height:50% width: 50%;">
			  </div>
	       </div>
       </div>
    </div>
</div>
</form:form>
<input type="hidden" id="matchFileTimeStamp" name="matchFileTimeStamp" value="${session_match.setup.matchFileTimeStamp}"></input>
<input type="hidden" id="select_page" name="select_page" value="${session_selected_page}"></input>
<input type="hidden" id="client_logo_file" name="client_logo_file" value="${session_client_logo}"></input>
</body>
</html>