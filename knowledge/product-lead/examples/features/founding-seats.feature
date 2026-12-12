Feature: Founding Member seats
  $149/year for the first 100 members (docs/01 pricing). Seats are open to every eligible member,
  awarded on business criteria only, never race (docs/01 §6.3).

  Rule: No more than 100 Founding seats are ever sold

    Example: Seat 100 is sold
      Given 99 Founding seats are taken
      When Cara completes Founding checkout
      Then she receives the "Welcome, Founding Member" email
      And the pricing page shows "Founding seats are full"

    Example: Seat 101 is offered Member pricing instead
      Given 100 Founding seats are taken
      When Dee opens the pricing page
      Then she does not see the Founding Member offer
      And she sees Member at "$29/month or $249/year"
