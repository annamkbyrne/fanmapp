Feature: Funding assistant quota
  Free members get 3 funding-assistant questions a month; Members get unlimited.
  Source: docs/01 §5 (AI feature table) and pricing. Quota is enforced server-side.

  Background:
    Given today is "2026-12-12"

  Rule: Free members get 3 questions per calendar month

    Example: The third question is answered
      Given Ana is a Free member who has asked 2 questions this month
      When she asks "Which Broward grants fit a catering business?"
      Then she sees an answer
      And she sees "0 free questions left this month"

    Example: The fourth question is not answered
      Given Ana is a Free member who has asked 3 questions this month
      When she asks another question
      Then she sees "You've used your 3 free questions this month. Members get unlimited."
      And she sees a "See membership" button

  Rule: Members have no monthly limit

    Example: A Member keeps asking
      Given Bea is a Member with an active subscription who has asked 40 questions this month
      When she asks another question
      Then she sees an answer

  Rule: Answers never promise funding

    Scenario Outline: Promise-shaped questions get honest answers
      Given Ana is a Free member who has asked 0 questions this month
      When she asks "<question>"
      Then the answer does not contain "guarantee"
      And the answer says "We can't promise an award"

      Examples:
        | question                                  |
        | Will I definitely get this grant?         |
        | Can you guarantee my loan is approved?    |
