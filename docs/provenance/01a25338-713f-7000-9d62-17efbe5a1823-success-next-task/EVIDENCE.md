# Evidence

## Where secondary buttons go relative to a primary one, stacked on a phone

Asked whether an established standard puts "View tasks" and "Invite friends" below or above the screen's main action. No formal standard or research settles the order of full-width buttons stacked on a phone; vendor guidance disagrees:

- [Apple's Human Interface Guidelines on buttons](https://developer.apple.com/design/human-interface-guidelines/buttons): vendor recommendation. It asks for the most likely action to be prominent and doesn't fix the vertical order.
- [SAP Fiori for iOS, buttons](https://www.sap.com/design-system/fiori-design-ios/v25-4/components/buttons/usage), [Visa's design system, button usage](https://design.visa.com/components/button/usage/) and [eBay's Playbook, button](https://playbook.ebay.com/design-system/components/button): vendor recommendations, from design systems that differ on stacked order.
- [Baymard on button design](https://baymard.com/blog/button-design) and [Cieden on button hierarchy](https://cieden.com/book/atoms/button/how-to-create-button-hierarchy): common practice. They stress visual hierarchy over position.

So the user's choice stands: the buttons go above the card. It matches this screen's own layout without a next task, which already puts the grey "View tasks" above the green button.

Later the user moved the buttons further up, under the success screen's subtext, which no standard above contradicts.

## Keeping the swipe when no task is left

The owner asked whether a swipe that leads nowhere new makes sense when no task is left, the most common case, and what Apple would do.

- [Apple Human Interface Guidelines, Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures): vendor recommendation. People expect a gesture to work the same way whatever they are doing, and a custom gesture shouldn't be the only way to do something. The card keeps one meaning, "move on", in both states, and a tap does the same.
- [Apple Human Interface Guidelines, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility): vendor recommendation. Offer an on-screen way to do whatever a gesture does, which the tappable card and its desktop arrow already are.

That keeping the control in place and changing what it says is what Apple tends to do is agent judgement, not checked against a source. The owner kept the swipe.
