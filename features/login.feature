Feature: Login functionality

  Scenario: Successful login with valid credentials
    Given I am on the login page
    When I enter username "rohitagent" and password "Rohit@123"
    And I click the login button
    Then I should be redirected to the dashboard



  Scenario: Failed login with invalid credentials
    Given I am on the login page
    When I enter username "wronguser" and password "Wrong@123"
    And I click the login button
    Then I should see an error message "Username or Password Incorrect"




  Scenario: Field validation for empty credentials
    Given I am on the login page
    When I leave both username and password fields empty
    And I click the login button
    Then I should see field validation messages for required fields



  Scenario: Agent ready state transition after web phone selection
    Given I am successfully logged in as agent
    And I am on the dial screen with agent in "Stop" state
    And I can see both Web and Remote webphone options
    When I select the "Web" webphone option
    And I allow microphone permissions
    Then I should see server connected alert in green color
    And I should see agent status changed to "Ready"
