```jsp
<%@ page language="java" contentType="text/html; charset=ISO-8859-1"
    pageEncoding="ISO-8859-1"%>

<%@ taglib prefix="c" uri="jakarta.tags.core"%>
<%@ taglib prefix="form"
    uri="http://www.springframework.org/tags/form"%>

<!DOCTYPE html>

<html>

<head>

    <meta charset="utf-8"
        name="viewport"
        content="width=device-width, initial-scale=1">

    <title>Test Match Fruit Output Screen</title>

    <!-- jQuery -->
    <script src="<c:url value='/webjars/jquery/3.6.0/jquery.min.js'/>"></script>

    <!-- Bootstrap -->
    <script src="<c:url value='/webjars/bootstrap/5.1.3/js/bootstrap.bundle.min.js'/>"></script>

    <!-- TEST FRUIT BOARD JS -->
    <script src="<c:url value='/resources/javascript/test-fruit-board.js'/>"></script>

    <!-- COMMON INDEX JS -->
    <script src="<c:url value='/resources/javascript/index.js'/>"></script>

    <!-- Bootstrap CSS -->
    <link rel="stylesheet"
        href="<c:url value='/webjars/bootstrap/5.1.3/css/bootstrap.min.css'/>">

    <!-- Font Awesome -->
    <link rel="stylesheet"
        href="<c:url value='/webjars/font-awesome/6.0.0/css/all.min.css'/>">

    <!-- Google Fonts -->
    <link rel="preconnect"
        href="https://fonts.googleapis.com">

    <link href="https://fonts.googleapis.com/css2?family=Rajdhani:wght@600;700&family=Oswald:wght@500;600;700&family=Inter:wght@500;600;700&display=swap"
        rel="stylesheet">

    <!-- Common Fruit Theme -->
    <link rel="stylesheet"
        href="<c:url value='/resources/css/fruit-theme.css'/>">

    <!-- TEST FRUIT BOARD CSS -->
    <link rel="stylesheet"
        href="<c:url value='/resources/css/test-fruit-board.css'/>">


    <script type="text/javascript">

        /*
         * Keyboard handling
         *
         * This is kept the same as fruit.jsp so that
         * index.js receives the A key and all other
         * existing keyboard commands.
         */
         $(document).on("keydown", function(e) {

             processUserSelectionData(
                 'LOGGER_FORM_KEYPRESS',
                 e.which,
                 e.key
             );

         });


        /*
         * Read match data continuously.
         *
         * This is required so that:
         * window.LAST_MATCH_DATA
         *
         * is populated before the A key is processed.
         */
        setInterval(() => {

            processCricketProcedures(
                'READ-MATCH-AND-POPULATE'
            );

        }, 1000);

    </script>

</head>


<body>

    <!--
         Test Fruit form

         IMPORTANT:
         The action must be change_to_testfruit
         because this is the action used by the
         A-key navigation in index.js.
    -->
    <form:form
    name="test_fruit_form"
        autocomplete="off"
        action="change_to_testfruit"
        method="POST">


        <div class="content py-8"
            style="background-color: #0A1747; color: #FFFFFF">

            <div class="row text-nowrap"
                style="height:100%; width:100%;">

                <div class="col-xl">

                    <span class="anchor"></span>

                    <div class="card-body">

                        <!--
                             Test Fruit board captions/container.

                             test-fruit-board.js should populate
                             this div when renderTestFruitBoard()
                             is called.
                        -->
                        <div id="fruit_captions_div"
                            class="form-group row row-bottom-margin ml-2">

                        </div>

                    </div>

                </div>

            </div>

        </div>

    </form:form>


    <!-- Match timestamp -->
    <input type="hidden"
        id="matchFileTimeStamp"
        name="matchFileTimeStamp"
        value="${session_match.setup.matchFileTimeStamp}">


    <!--
         Current selected page.

         IMPORTANT:
         Do NOT leave this as ${session_selected_page}
         if the controller does not set it to testfruit.

         We want the Test Fruit page to identify itself
         as "testfruit".
    -->
    <input type="hidden"
        id="select_page"
        name="select_page"
        value="testfruit">


    <!-- Client logo -->
    <input type="hidden"
        id="client_logo_file"
        name="client_logo_file"
        value="${session_client_logo}">


</body>

</html>
```
