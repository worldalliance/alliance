--
-- PostgreSQL database dump
--

\restrict JTmjao9fMdwVMntnFRhiatl6LiM5YNoVUg1tgBloAcznF3B5u1iGpYb9322yJBz

-- Dumped from database version 17.10 (Homebrew)
-- Dumped by pg_dump version 17.10 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: action_suite; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_suite (id, name, "createdAt", "updatedAt", "deletedAt") FROM stdin;
1	Onboarding	2025-11-03 11:27:59.186297-08	2025-11-03 11:27:59.186297-08	\N
100	Week 1: Street sweep	2025-12-30 10:00:00-08	2025-12-30 10:00:00-08	\N
101	Week 2: Library cards	2025-12-30 10:00:00-08	2025-12-30 10:00:00-08	\N
102	Week 3: Kitchen energy check	2025-12-30 10:00:00-08	2025-12-30 10:00:00-08	\N
103	Week 4: Rain barrel rebates	2025-12-30 10:00:00-08	2025-12-30 10:00:00-08	\N
104	Week 5: Thank-you notes and next month's project	2025-12-30 10:00:00-08	2025-12-30 10:00:00-08	\N
105	Week 6: Pollinator patches	2025-12-30 10:00:00-08	2025-12-30 10:00:00-08	\N
\.


--
-- Data for Name: project; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.project (id, name, "createdAt", "updatedAt", category, "deletedAt", slug) FROM stdin;
\.


--
-- Data for Name: action; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action (id, name, image, body, "shortDescription", "updatedAt", "taskFormId", "timeEstimate", archived, "suiteId", priority, "usersJoined", "preventCompletion", "publicOnly", "squareThumbnailImage", "squareThumbnailImageAlt", "usersCompleted", "shouldCompleteAfterDeadline", "visibilityMode", optional, onboarding, "isContractSigningAction", "isForumParticipationAction", "computedAutocompleteAt", "customStatType", "customStatLabel", "customStatValue", "customStatGoal", "cohortExpression", "createdAt", "forumParticipationPostId", "forumParticipationIncludeChildren", reviewers, "staffPreview", "projectId", category, "prerequisiteActionIds", "deletedAt", slug, "taskKind", "usersJoinedComputation") FROM stdin;
75	Test current action	\N		This is an action that will show in the tasks page for CI testing.	2026-02-11 12:17:46.16237-08	68	0	f	\N	0	0	f	f	\N	\N	0	f	all_members	f	f	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2026-02-11 20:07:39.574563-08	\N	f	[]	f	\N	{}	{}	\N	test-current-action	form	12
100	Spend 20 minutes picking up litter on your street	\N	Grab a bag and a pair of gloves and spend 20 minutes collecting litter on your street or a nearby park path.\n\nCount the bags you fill so we can add up the total across members.	A short sweep by many members adds up to a visibly cleaner neighborhood.	2025-12-29 10:00:00-08	1000	25	f	100	0	51	f	f	\N	\N	46	f	public	f	f	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2025-12-29 10:00:00-08	\N	f	[]	f	\N	{}	{}	\N	spend-20-minutes-picking-up-litter-on-your-street	form	36
101	Get a library card and borrow one book	\N	Visit your local library, sign up for a card if you don't have one, and borrow any book.\n\nBranches report usage to their councils, so every new card is a small vote for keeping them open.	Library usage numbers help keep branch hours and budgets in place.	2026-01-05 10:00:00-08	1001	30	f	101	0	51	f	f	\N	\N	41	f	public	f	f	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2026-01-05 10:00:00-08	\N	f	[]	f	\N	{}	{}	\N	get-a-library-card-and-borrow-one-book	form	37
102	Recommend a book to other members	\N	Tell other members about a book you'd recommend, and why. We'll collect the answers into a reading list.	A shared reading list for members who want one.	2026-01-05 10:00:00-08	1002	10	f	101	0	51	f	f	\N	\N	40	f	public	f	f	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2026-01-05 10:00:00-08	\N	f	[]	f	\N	{}	{}	\N	recommend-a-book-to-other-members	form	38
103	Check your fridge temperature and door seals	\N	Put a thermometer in your fridge for an hour, then check the door seals by closing the door on a sheet of paper. If the paper slides out easily, the seal may need replacing.	A fridge set a few degrees too cold wastes energy every hour of the day.	2026-01-12 10:00:00-08	1003	15	f	102	0	51	f	f	\N	\N	47	f	public	f	f	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2026-01-12 10:00:00-08	\N	f	[]	f	\N	{}	{}	\N	check-your-fridge-temperature-and-door-seals	form	39
104	Find out whether your area offers rain barrel rebates	\N	Search your water utility's website, or call them, to find out whether they offer a rebate on rain barrels. Note the amount and any conditions.	Many water utilities pay part of the cost of a rain barrel, but few people know.	2026-01-19 10:00:00-08	1004	20	f	103	0	51	f	f	\N	\N	44	f	public	f	f	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2026-01-19 10:00:00-08	\N	f	[]	f	\N	{}	{}	\N	find-out-whether-your-area-offers-rain-barrel-rebates	form	40
105	Write a thank-you note to a public worker	\N	Write a short note thanking a public worker in your area: a librarian, a bus driver, a park crew, or anyone else whose work you rely on. Hand it over or post it.	Librarians, bus drivers and park crews rarely hear that their work is noticed.	2026-01-30 10:00:00-08	1005	15	f	104	0	51	f	f	\N	\N	21	f	public	f	f	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2026-01-30 10:00:00-08	\N	f	[]	f	\N	{}	{}	\N	write-a-thank-you-note-to-a-public-worker	form	41
106	Vote on next month's group project	\N	Pick the project you'd most like members to take on next month. The option with the most votes wins.	Members choose what we work on together next month.	2026-01-30 10:00:00-08	1006	5	f	104	0	51	f	f	\N	\N	22	f	public	f	f	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2026-01-30 10:00:00-08	\N	f	[]	f	\N	{}	{}	\N	vote-on-next-month-s-group-project	form	42
107	Discuss what makes a good group project	\N	Tell other members which past project you enjoyed most, and what you'd change about how we run them.	Share what you've liked, and not liked, about past projects.	2026-01-30 10:00:00-08	1007	10	f	104	0	51	f	f	\N	\N	26	f	public	f	f	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2026-01-30 10:00:00-08	\N	f	[]	f	\N	{}	{}	\N	discuss-what-makes-a-good-group-project	form	43
108	Plan a small pollinator patch	\N	Pick a sunny spot, even a window box, and choose three native plants that flower at different times of year.	A square meter of native flowers feeds bees and butterflies all summer.	2026-02-06 10:00:00-08	1008	20	f	105	0	0	f	f	\N	\N	0	f	public	f	f	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2026-02-06 10:00:00-08	\N	f	[]	f	\N	{}	{}	\N	plan-a-small-pollinator-patch	form	44
10	Make a reliability plan	\N	This action is to help the office understand how members plan to complete tasks.	This action is to help the office understand how members plan to complete tasks.	2026-02-11 12:17:45.950697-08	5	3	f	1	-1	51	f	f	\N	\N	51	f	public	f	t	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2025-09-01 21:05:18.67719-07	\N	f	[]	f	\N	{meta}	{}	\N	make-a-reliability-plan	form	23
11	Sign your membership contract	\N	The reliability of members allows us to make effective plans. This action requests an initial commitment from new members.	The reliability of members allows us to make effective plans.	2026-02-11 12:17:46.039005-08	6	2	f	1	10	51	f	f	\N	\N	51	f	public	f	t	t	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2025-09-08 23:17:05.473179-07	\N	f	[]	f	\N	{meta}	{}	\N	sign-your-membership-contract	form	24
9	Set up your account	\N	This action is to ensure members can easily learn about one another.	Profile pictures and descriptions help members learn about one another.	2026-02-11 12:17:45.972658-08	3	3	f	1	-2	51	f	f	1765925205045.webp	Members	51	f	public	f	t	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2025-08-30 22:34:46.781779-07	\N	f	[]	f	\N	{meta}	{}	\N	set-up-your-account	form	35
72	Explore the platform	\N	This action is to help familiarize new members with the platform.	This action is to help familiarize new members with the platform.	2026-02-11 12:17:45.929046-08	65	3	f	1	-3	51	f	f	\N	\N	51	f	all_members	f	t	f	f	\N	none	\N	\N	\N	{"type": "AllMembers"}	2026-01-30 00:15:04.848213-08	\N	f	[]	f	\N	{}	{}	\N	explore-the-platform	form	13
\.


--
-- Data for Name: community; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.community (id, name, description, photo, "createdAt", "updatedAt", public, "maxCapacity", "allowMemberInvites", "allowStaffAssignments", "deletedAt") FROM stdin;
1	Community A	Members who work on actions together, led by Pip Marigold (Leader).	\N	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	f	10	t	t	\N
2	Community B	Members who work on actions together, led by Otto Bramblecrest (Leader).	\N	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	f	10	t	t	\N
3	Community C	Members who work on actions together, led by Juniper Vale (Leader).	\N	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	f	10	t	t	\N
4	Community D	Members who work on actions together, led by Rufus Tinkerton (Leader).	\N	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	f	10	t	t	\N
5	Community E	Members who work on actions together, led by Mabel Sprocket (Leader).	\N	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	f	10	t	t	\N
\.


--
-- Data for Name: campaign; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.campaign (id, name, code, picture, "createdAt", "updatedAt", kind, "communityId", "deletedAt", "invitePageDescription") FROM stdin;
\.


--
-- Data for Name: city; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.city (id, name, admin1, admin2, "countryCode", "countryName", latitude, longitude, "asciiName", "englishName", "deletedAt") FROM stdin;
\.


--
-- Data for Name: cluster; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.cluster (id, "displayName", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: editable_content; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.editable_content (id, body, attachments, "createdAt", "updatedAt") FROM stdin;
1000	Welcome to the forum! This is the place to share what you've done, ask questions about an action, and swap ideas for future projects.\n\nPlease be kind: everyone here gives up some of their week to help.	[]	2026-01-02 01:00:00-08	2026-01-02 01:00:00-08
1001	Thanks for setting this up! Excited to get started.	[]	2026-01-02 13:00:00-08	2026-01-02 13:00:00-08
1002	Is there a way to see past actions?	[]	2026-01-03 01:00:00-08	2026-01-03 01:00:00-08
1003	Yes, they're on your profile and on each action's page.	[]	2026-01-03 13:00:00-08	2026-01-03 13:00:00-08
1004	Hello from the lake, where it is very cold.	[]	2026-01-04 01:00:00-08	2026-01-04 01:00:00-08
1005	I found a single roller skate and a garden gnome. What did everyone else find?	[]	2026-01-09 01:00:00-08	2026-01-09 01:00:00-08
1006	A full set of bowling pins. Truly baffling.	[]	2026-01-09 13:00:00-08	2026-01-09 13:00:00-08
1007	Three umbrellas, all inside out.	[]	2026-01-10 01:00:00-08	2026-01-10 01:00:00-08
1008	Bowling pins! There must be a story there.	[]	2026-01-10 13:00:00-08	2026-01-10 13:00:00-08
1009	Mostly bottle caps, but a lot of them.	[]	2026-01-11 01:00:00-08	2026-01-11 01:00:00-08
1010	Bottle caps add up fast. Nice work.	[]	2026-01-11 13:00:00-08	2026-01-11 13:00:00-08
1011	Post the book you recommended for the library action here too, so we can all see the list in one place.	[]	2026-01-16 01:00:00-08	2026-01-16 01:00:00-08
1012	A field guide to the birds of my region. It changed my morning walks.	[]	2026-01-16 13:00:00-08	2026-01-16 13:00:00-08
1013	Anything about the history of bicycles.	[]	2026-01-17 01:00:00-08	2026-01-17 01:00:00-08
1014	Seconded. Bird guides are underrated.	[]	2026-01-17 13:00:00-08	2026-01-17 13:00:00-08
1015	A lot of you found your fridge set colder than it needs to be. Around 4°C (39°F) keeps food safe without wasting energy.	[]	2026-01-24 01:00:00-08	2026-01-24 01:00:00-08
1016	Mine was at 1°C. Fixed it, and the lettuce is happier.	[]	2026-01-24 13:00:00-08	2026-01-24 13:00:00-08
1017	The paper test showed my seal is worn. Ordering a new one.	[]	2026-01-25 01:00:00-08	2026-01-25 01:00:00-08
1018	Good catch. A worn seal is an easy fix.	[]	2026-01-25 13:00:00-08	2026-01-25 13:00:00-08
1019	The vote is open on next month's project. If you have an idea that isn't on the list, share it here.	[]	2026-02-09 01:00:00-08	2026-02-09 01:00:00-08
1020	A seed swap would be fun in the spring.	[]	2026-02-09 08:48:00-08	2026-02-09 08:48:00-08
1021	Repair café, please! I have three toasters to fix.	[]	2026-02-09 16:36:00-08	2026-02-09 16:36:00-08
1022	Only three? Bring them all.	[]	2026-02-10 00:24:00-08	2026-02-10 00:24:00-08
1023	Could we do a coat drive before winter ends?	[]	2026-02-10 08:12:00-08	2026-02-10 08:12:00-08
\.


--
-- Data for Name: form_snapshot; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.form_snapshot (id, schema, hash, "createdAt", "deletedAt") FROM stdin;
44	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "field-1770748795855", "kind": "textarea", "rows": 3, "type": "input", "label": "Please fill this in", "required": false}, {"id": "field-1770748801349", "kind": "checkbox", "type": "input", "label": "Please check this box", "required": true}]}], "submit": {"label": "Complete"}, "description": "", "outputViews": []}	cf10a8bad73973712ef5c6a4aafdd12c5e646a53c01d3af31b1305eaca307e73	2026-04-28 17:56:00.162943-07	\N
1	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "block-1761685068051", "kind": "text", "text": "You are responsible for completing tasks on time. However, we offer a variety of systems to help. ", "type": "display"}, {"id": "block-1761693746972", "kind": "header", "text": "Notifications", "type": "display", "level": 3}, {"id": "field-1757527742080", "kind": "phone", "type": "input", "label": "By default, you will receive **text notifications** when you are assigned a task. Please enter your phone number below.", "required": true, "placeholder": "", "customValidatorId": 19, "autoExtractUserData": true}, {"id": "block-1761694220260", "kind": "text", "text": "You can pick a preferred time to receive automated notifications. Please pick a time when you are likely to be free.", "type": "display"}, {"id": "field-1761685585408", "kind": "timezone", "type": "input", "label": "What’s your timezone?", "required": true, "autoExtractUserData": true}, {"id": "field-1761692184325", "kind": "time", "type": "input", "label": "What time of day would you prefer to be sent notifications?", "required": true, "autoExtractUserData": true}]}, {"id": "page-2", "title": "Page 2", "fields": [{"id": "block-1761694458696", "kind": "text", "text": "You are responsible for completing tasks on time. However, we offer a variety of systems to help. ", "type": "display"}, {"id": "block-1761693724496", "kind": "header", "text": "Groups", "type": "display", "level": 3}, {"id": "block-1761692738480", "kind": "text", "text": "In addition to being a general member of the Alliance, you can also join a smaller Alliance group. Alliance groups consist of members who hold one another accountable and can convene for smaller-scale activities, such as discussions.\\n\\nYour group lead will remind you of deadlines and answer any questions you have about your tasks.", "type": "display"}, {"id": "field-1761692743909", "kind": "radio", "type": "input", "label": "Would you like to join a group? If so, we will match you to an existing group in 3-5 days.", "options": [{"label": "Yes", "value": "yes"}, {"label": "No", "value": "no"}], "required": true, "visibleIfFormula": {"formula": "condition1", "conditions": {"condition1": {"kind": "validator", "validatorId": 22, "resultEquals": false}}}}, {"id": "field-1764895591141", "kind": "checkbox", "type": "input", "label": "You were added to a group automatically when you signed up. Click on the \\"Groups\\" page in the menu to see your group.", "required": true, "visibleIfFormula": {"formula": "condition1", "conditions": {"condition1": {"kind": "validator", "validatorId": 22, "resultEquals": true}}}}]}, {"id": "page-3", "title": "Page 3", "fields": [{"id": "block-1761694470582", "kind": "text", "text": "You are responsible for completing tasks on time. However, we offer a variety of systems to help. ", "type": "display"}, {"id": "block-1761693782406", "kind": "header", "text": "Other systems", "type": "display", "level": 3}, {"id": "block-1770399385015", "kind": "text", "text": "Members use a variety of other methods to complete tasks on time. Right now, every task has a 7-day window in which it can be completed, so you can set a recurring reminder for yourself at any time.", "type": "display"}, {"id": "field-1761692883765", "kind": "multiselect", "type": "input", "label": "Which of these methods do you plan to use?", "options": [{"label": "Make a recurring calendar event", "value": "option1"}, {"label": "Set a recurring alarm on my phone", "value": "option2"}, {"label": "None", "value": "option3"}, {"label": "Other", "value": "option4"}], "required": true}, {"id": "field-1765503420282", "kind": "textarea", "rows": 1, "type": "input", "label": "Please create a recurring calendar event now.", "required": true, "placeholder": "What time is the event? E.g., Mondays at 6pm.", "visibleIfFormula": {"formula": "condition1", "conditions": {"condition1": {"kind": "includesOption", "when": "field-1761692883765", "includesOption": "option1"}}}}, {"id": "field-1765503477581", "kind": "textarea", "rows": 1, "type": "input", "label": "Please create a recurring alarm now.", "required": true, "placeholder": "What time is the alarm? E.g., Mondays at 6pm.", "visibleIfFormula": {"formula": "condition1", "conditions": {"condition1": {"kind": "includesOption", "when": "field-1761692883765", "includesOption": "option2"}}}}, {"id": "field-1765488765875", "kind": "textarea", "rows": 2, "type": "input", "label": "(Optional) Explain your plan to complete tasks on time. This will help us develop recommendations for future members.", "required": false, "placeholder": "Please be as specific as you can.", "visibleIfFormula": {"formula": "condition1", "conditions": {"condition1": {"kind": "includesOption", "when": "field-1761692883765", "includesOption": "option4"}}}}]}], "submit": {"label": "Complete"}, "description": "", "outputViews": []}	e672da3e09fbc4c8dbc6c52e05e9b0115bf0540620a7607505be29f9a2d6397b	2026-04-28 17:56:00.162943-07	\N
43	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "field-1769641789516", "kind": "multiselect", "type": "input", "label": "These are some pages that are helpful to know about:", "options": [{"label": "Click **Information** in the menu to see Alliance resources and action updates in one place.", "value": "option1"}, {"label": "Go through the member directory (accessible on the **Information** page) and send friend requests to people you know.", "value": "option2"}, {"label": "Click **Actions** in the menu to see past Alliance actions.", "value": "option3"}, {"label": "Click **Messages** in the menu. Feel free to send staff members any questions, comments, or concerns.", "value": "option4"}], "required": false}, {"id": "field-1769641739257", "kind": "multiselect", "type": "input", "label": "To develop a sense for the kinds of actions the Alliance takes, you can review a few previous actions that members reported enjoying:", "options": [{"label": "Review [Report a pothole in your community](https://worldalliance.org/actions/50).", "value": "option1"}, {"label": "Review [Decide how to allocate $1,000 next week](https://worldalliance.org/actions/47).", "value": "option2"}, {"label": "Review [Read and discuss an article about global inequality](https://worldalliance.org/actions/26). Feel free to contribute to the associated discussion.", "value": "option3"}], "required": false}]}], "submit": {"label": "Complete"}, "description": "", "outputViews": []}	1557d8cd2a7c29344cc6966896ac5a0fb6221e6b94c1a2846513bd1d46105350	2026-04-28 17:56:00.162943-07	\N
29	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "field-1756502285865", "kind": "checkbox", "type": "input", "label": "**Step 1**: Go to your profile page by clicking your name in the left menu.", "required": true, "visibleIfFormula": {"formula": "condition1", "conditions": {"condition1": {"kind": "deviceType", "deviceType": ["tablet", "desktop"]}}}}, {"id": "field-1763071739304", "kind": "checkbox", "type": "input", "label": "**Step 1**: Go to your profile page by tapping the default profile photo in the top right.", "required": true, "visibleIfFormula": {"formula": "condition1", "conditions": {"condition1": {"kind": "deviceType", "deviceType": ["mobile"]}}}}, {"id": "field-1757526963938", "kind": "checkbox", "type": "input", "label": "**Step 2**: Upload a profile photo by clicking \\"Edit Profile\\" and clicking your profile picture.", "required": true, "visibleIfFormula": {"formula": "condition1", "conditions": {"condition1": {"kind": "deviceType", "deviceType": ["tablet", "desktop"]}}}, "customValidatorId": 3}, {"id": "field-1763071833670", "kind": "checkbox", "type": "input", "label": "**Step 2**: Upload a profile photo by tapping \\"Edit Profile\\" and tapping your profile picture.", "required": true, "visibleIfFormula": {"formula": "condition1", "conditions": {"condition1": {"kind": "deviceType", "deviceType": ["mobile"]}}}, "customValidatorId": 3}, {"id": "field-1756502321564", "kind": "checkbox", "type": "input", "label": "**Step 3**: Write a few sentences about yourself in your profile description.", "required": true, "customValidatorId": 2}, {"id": "block-1768431883854", "kind": "text", "text": "**Step 4**: Where do you spend most of your time?\\n\\nActions are often location-specific. If we do not know your location:\\n- We will be unable to assign certain tasks to you.\\n- Some tasks we assign will not include helpful, location-specific details.", "type": "display"}, {"id": "field-1768431586758", "kind": "city", "type": "input", "label": "In the future, you can change your location in [Settings](https://worldalliance.org/settings).", "required": false, "minLength": 1, "placeholder": "Search for a city"}]}], "submit": {"label": "Complete"}, "description": "", "outputViews": []}	20dfd4f8bb791551824fdd7ad11da86e37cc746341dc9f3108066d6299327efe	2026-04-28 17:56:00.162943-07	\N
41	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "block-1757282221917", "kind": "text", "text": "Welcome to the Alliance. We’re a group of people coordinating to address global crises: extreme poverty, environmental destruction, the breakdown of democratic institutions, and dangerous technological development.\\n\\n**Membership in the Alliance means:**\\n1. You will receive tasks on this page. They will require no more than 15 minutes per week.\\n2. You are expected to complete every task you receive by its deadline.\\n\\nOur vision is that these tasks will someday enable millions of people worldwide to carry out expert-developed plans. Right now, we are running small experiments to prepare for future growth.\\n\\nWe take member reliability seriously because it is what allows us to make effective plans. Therefore, the first task that all members complete is to review and sign a contract that describes our exact expectations.", "type": "display"}, {"id": "field-1757281780973", "kind": "checkbox", "type": "input", "label": "**Step 1**: Go to your contract page at [this link](/contract).", "required": true}, {"id": "field-1757281816692", "kind": "checkbox", "type": "input", "label": "**Step 2**: Sign the contract.", "required": true, "customValidatorId": 1}]}], "submit": {"label": "Complete"}, "description": "", "outputViews": []}	d84a86e0ccf25514385f9259830779714fa51c47cb77d883de8b39defa434ab3	2026-04-28 17:56:00.162943-07	\N
2000	{"blocks": [{"id": "block-update-100-0", "kind": "text", "text": "Across 29 streets and parks, members collected 64 bags of litter in a single week.", "type": "display"}, {"id": "block-update-100-1", "kind": "text", "text": "The strangest find was a full set of bowling pins, now living a second life in a community garden.", "type": "display"}]}	7f1d00ebfa7f9998ee872afa67618846cd995a3ccbe57247ffd8a836d721e3cb	2025-12-27 10:00:00-08	\N
1000	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "block-100-0", "kind": "text", "text": "Wear gloves, and leave anything sharp or hazardous for your local council to collect.", "type": "display"}, {"id": "field-100-1", "kind": "checkbox", "type": "input", "label": "I spent 20 minutes picking up litter", "required": true}, {"id": "field-100-2", "kind": "number", "type": "input", "label": "How many bags did you fill?", "required": false}, {"id": "field-100-3", "kind": "textarea", "rows": 3, "type": "input", "label": "What was the strangest thing you found?", "required": false}]}], "outputViews": []}	3c7c5ec3c98e71410a4ead352a2b53446743d5d07221beb8806cf45418b5ab81	2025-12-27 10:00:00-08	\N
1001	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "field-101-0", "kind": "radio", "type": "input", "label": "Did you already have a library card?", "options": [{"label": "Yes", "value": "yes"}, {"label": "No", "value": "no"}], "required": true}, {"id": "field-101-1", "kind": "checkbox", "type": "input", "label": "I borrowed a book", "required": true}, {"id": "field-101-2", "kind": "textarea", "rows": 3, "type": "input", "label": "Which book did you borrow?", "required": false}]}], "outputViews": []}	e3bb92269b63b02c85036dab9a067b997c9a6524e3eaf4fc1b992bb55965a227	2025-12-27 10:00:00-08	\N
2001	{"blocks": [{"id": "block-update-101-0", "kind": "text", "text": "18 members signed up for their first library card, and members borrowed 41 books in total.", "type": "display"}]}	70cadff013380fdcf1e7647a165d32f1b70665bf4ecf6ae598491f7a11bb6bd6	2025-12-27 10:00:00-08	\N
1002	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "field-102-0", "kind": "textarea", "rows": 3, "type": "input", "label": "Which book do you recommend?", "required": false}, {"id": "field-102-1", "kind": "textarea", "rows": 3, "type": "input", "label": "Why should another member read it?", "required": false}]}], "outputViews": []}	3d526bfe6774edc1479cf4f84003766e8fe578dfc8f8e55fd21da28394e52ba1	2025-12-27 10:00:00-08	\N
1003	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "block-103-0", "kind": "header", "text": "Step 1", "type": "display", "level": 4}, {"id": "field-103-1", "kind": "number", "type": "input", "label": "What temperature did your fridge read?", "required": false}, {"id": "block-103-2", "kind": "header", "text": "Step 2", "type": "display", "level": 4}, {"id": "field-103-3", "kind": "radio", "type": "input", "label": "Did the paper slide out easily?", "options": [{"label": "Yes", "value": "yes"}, {"label": "No", "value": "no"}], "required": true}, {"id": "field-103-4", "kind": "checkbox", "type": "input", "label": "I adjusted my fridge's setting if needed", "required": true}]}], "outputViews": []}	00864f46116befc356a5b664b290f170aee0fbdd0c55d5e32f7a57eb96cdc54d	2025-12-27 10:00:00-08	\N
2004	{"blocks": [{"id": "block-update-104-0", "kind": "text", "text": "Members in 22 areas found a rebate, averaging $45 per barrel.", "type": "display"}]}	d6915f1984e624e1abde564b184ca7b4360dd63c6045d92c063ea891b7a0a298	2025-12-27 10:00:00-08	\N
2003	{"blocks": [{"id": "block-update-103-0", "kind": "text", "text": "One in three members found their fridge set colder than the recommended range, and most adjusted it on the spot.", "type": "display"}, {"id": "block-update-103-1", "kind": "text", "text": "Seven members found a worn door seal.", "type": "display"}]}	f6217d5d39dba77cfcca0e7f05bcd5ddecb807845d2d89c3b38fc98e3e8bc6d9	2025-12-27 10:00:00-08	\N
1004	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "field-104-0", "kind": "radio", "type": "input", "label": "Does your area offer a rebate?", "options": [{"label": "Yes", "value": "yes"}, {"label": "No", "value": "no"}], "required": true}, {"id": "field-104-1", "kind": "number", "type": "input", "label": "If so, how much is it, in dollars?", "required": false}, {"id": "field-104-2", "kind": "textarea", "rows": 3, "type": "input", "label": "Any conditions worth knowing?", "required": false}]}], "outputViews": []}	b4a7dac842de6be1bdbe41787fd05e95c81d4ba989a1827d759582ff8c2ea7a1	2025-12-27 10:00:00-08	\N
1005	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "field-105-0", "kind": "textarea", "rows": 3, "type": "input", "label": "Who did you thank?", "required": false}, {"id": "field-105-1", "kind": "checkbox", "type": "input", "label": "I delivered my note", "required": true}]}], "outputViews": []}	a96895985f1308cb8931b66a40c75c24326d02d03a0c0a83b1aec34405d85c10	2025-12-27 10:00:00-08	\N
1006	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "field-106-0", "kind": "radio", "type": "input", "label": "Which project should we take on?", "options": [{"label": "Plant pollinator patches", "value": "plant-pollinator-patches"}, {"label": "Repair café weekend", "value": "repair-caf-weekend"}, {"label": "Coat drive", "value": "coat-drive"}], "required": true}, {"id": "field-106-1", "kind": "textarea", "rows": 3, "type": "input", "label": "Anything you'd add?", "required": false}]}], "outputViews": []}	cf0efa54e4a113a8751866b2ba359fade59efa2e03aadf3d1f60274137e50532	2025-12-27 10:00:00-08	\N
1007	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "field-107-0", "kind": "textarea", "rows": 3, "type": "input", "label": "Which past project did you enjoy most?", "required": false}, {"id": "field-107-1", "kind": "textarea", "rows": 3, "type": "input", "label": "What would you change?", "required": false}]}], "outputViews": []}	b5367d0bf47f20d13eac75c04ad4335df00128bcdb91c79c05c4999e589a2c7c	2025-12-27 10:00:00-08	\N
1008	{"pages": [{"id": "page-1", "title": "Page 1", "fields": [{"id": "field-108-0", "kind": "textarea", "rows": 3, "type": "input", "label": "Where will your patch go?", "required": false}, {"id": "field-108-1", "kind": "textarea", "rows": 3, "type": "input", "label": "Which three plants did you choose?", "required": false}]}], "outputViews": []}	4176bf09b09cc7beda745aefd110fdc333318e5a770e7a315b96a31422dbc5c2	2025-12-27 10:00:00-08	\N
\.


--
-- Data for Name: form; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.form (id, title, "createdAt", "updatedAt", "formSnapshotId", "deletedAt", slug) FROM stdin;
3	Onboarding form	2025-08-27 11:54:11.161537-07	2026-02-04 14:14:53.762397-08	29	\N	v1
5	Reliability form 25OCT28 update	2025-09-01 14:03:55.41553-07	2026-02-07 11:05:31.879747-08	1	\N	v1
6	Contract form	2025-09-08 16:18:14.893824-07	2026-02-04 14:03:46.059357-08	41	\N	v1
65	Explore the platform form	2026-01-29 16:15:40.807213-08	2026-02-04 14:19:56.573105-08	43	\N	v1
68	Test current action form	2026-02-11 12:07:55.737076-08	2026-02-11 12:07:55.737076-08	44	\N	v1
1000	Spend 20 minutes picking up litter on your street	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	1000	\N	v1
1001	Get a library card and borrow one book	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	1001	\N	v1
1002	Recommend a book to other members	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	1002	\N	v1
1003	Check your fridge temperature and door seals	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	1003	\N	v1
1004	Find out whether your area offers rain barrel rebates	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	1004	\N	v1
1005	Write a thank-you note to a public worker	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	1005	\N	v1
1006	Vote on next month's group project	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	1006	\N	v1
1007	Discuss what makes a good group project	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	1007	\N	v1
1008	Plan a small pollinator patch	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	1008	\N	v1
\.


--
-- Data for Name: mail; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mail (id, "sentMessageId", "to", status, "emailType", cid, "clickedLink", "renderedHtml", "createdAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."user" (id, name, email, password, "createdAt", "updatedAt", admin, "profilePicture", "profileDescription", over18, "referredById", "cityId", "referralCode", anonymous, "phoneNumber", "emailVerified", "socialNotifsPreference", "turnedOffAllNotifs", "emailNotifsForActions", "textNotifsForActions", "pushNotifsForActions", staff, "welcomeMailId", "forumDigestPreference", "preferredReminderTime", "timeZone", "shareEmailWithCommunityLead", "sharePhoneNumberWithCommunityLead", "formDataPreference", "customCityString", "shareInfoPublicly", "pushesForLikes", "pushesForComments", "pushesForFriendRequests", "optInMmsId", "undergoingGroupAssignment", "remindAboutUncompletedGroupMembers", "referredByInviteId", "pendingCommunityId", "phoneNumberUnsubscribed", "receiveReplyNotifications", "pushesForMessages", "referralSource", "pushesForActionUpdates", "clusterId", "referredByCampaignId", ambassador, "referredByShareUrlId", "inviteAssignmentKind", "inviteAssignmentCommunityId", "staffTitle", "staffDisplayOrder", "staffLink", "switchedDomainAt", "pushesForNewGroupMembers", "textsForNewGroupMembers", "sessionGeneration", "deletedAt", "isTestUser", "contractReminderSentAt", "inAppByDefault", "pushByDefault", "textByDefault", "emailByDefault", "phoneNumberVerifiedAt", "phoneConfirmationRequired") FROM stdin;
100	Ana Ortiz (Admin)	member100@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-12 19:00:00-08	2025-12-12 19:00:00-08	t	\N	Fixes old bicycles in the garage. Joined to help small efforts add up.	t	\N	\N	seed100	f	\N	t	\N	\N	\N	\N	\N	t	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
101	Barnaby Quill (Admin)	member101@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-13 20:00:00-08	2025-12-13 20:00:00-08	t	\N	Keeps a very opinionated sourdough starter. Here because neighbors can do more together.	t	\N	\N	seed101	f	\N	t	\N	\N	\N	\N	\N	t	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
102	Wren Fiddlesworth (Admin)	member102@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-14 21:00:00-08	2025-12-14 21:00:00-08	t	\N	Counts birds on the morning walk. Wants to leave the town tidier than it was found.	t	\N	\N	seed102	f	\N	t	\N	\N	\N	\N	\N	t	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
103	Pip Marigold (Leader)	member103@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-15 22:00:00-08	2025-12-15 22:00:00-08	f	\N	Builds birdhouses out of scrap wood. Believes a little time each week goes a long way.	t	\N	\N	seed103	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
104	Otto Bramblecrest (Leader)	member104@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-16 23:00:00-08	2025-12-16 23:00:00-08	f	\N	Plays the tuba in a community band. Curious how far a group of strangers can get.	t	\N	\N	seed104	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
105	Juniper Vale (Leader)	member105@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-18 00:00:00-08	2025-12-18 00:00:00-08	f	\N	Grows far too many tomatoes. Likes a plan with a clear finish line.	t	\N	\N	seed105	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
106	Rufus Tinkerton (Leader)	member106@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-19 01:00:00-08	2025-12-19 01:00:00-08	f	\N	Knits scarves for the whole street. Here to learn by doing.	t	\N	\N	seed106	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
107	Mabel Sprocket (Leader)	member107@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-20 02:00:00-08	2025-12-20 02:00:00-08	f	\N	Runs a tiny free library on the corner. Joined to help small efforts add up.	t	\N	\N	seed107	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
108	Gilbert Pebbleton (Member)	member108@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-20 19:00:00-08	2025-12-20 19:00:00-08	f	\N	Paints murals on fences, with permission. Here because neighbors can do more together.	t	\N	\N	seed108	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
109	Lulu Fernwhistle (Member)	member109@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-21 20:00:00-08	2025-12-21 20:00:00-08	f	\N	Collects maps of places not yet visited. Wants to leave the town tidier than it was found.	t	\N	\N	seed109	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
110	Ziggy Cobblestone (Member)	member110@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-22 21:00:00-08	2025-12-22 21:00:00-08	f	\N	Bakes bread for the neighbors on Sundays. Believes a little time each week goes a long way.	t	\N	\N	seed110	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
111	Hazel Nutley (Member)	member111@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-23 22:00:00-08	2025-12-23 22:00:00-08	f	\N	Repairs toasters nobody else will touch. Curious how far a group of strangers can get.	t	\N	\N	seed111	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
112	Milo Featherby (Member)	member112@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-24 23:00:00-08	2025-12-24 23:00:00-08	f	\N	Swims in the lake every month of the year. Likes a plan with a clear finish line.	t	\N	\N	seed112	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
113	Poppy Larkspur (Member)	member113@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-26 00:00:00-08	2025-12-26 00:00:00-08	f	\N	Teaches chess at the community center. Here to learn by doing.	t	\N	\N	seed113	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
114	Fennel Brightwater (Member)	member114@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-27 01:00:00-08	2025-12-27 01:00:00-08	f	\N	Fixes old bicycles in the garage. Joined to help small efforts add up.	t	\N	\N	seed114	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
115	Tansy Tumbleweed (Member)	member115@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-13 02:00:00-08	2025-12-13 02:00:00-08	f	\N	Keeps a very opinionated sourdough starter. Here because neighbors can do more together.	t	\N	\N	seed115	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
116	Rocco Puddlefoot (Member)	member116@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-13 19:00:00-08	2025-12-13 19:00:00-08	f	\N	Counts birds on the morning walk. Wants to leave the town tidier than it was found.	t	\N	\N	seed116	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
117	Esme Starling (Member)	member117@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-14 20:00:00-08	2025-12-14 20:00:00-08	f	\N	Builds birdhouses out of scrap wood. Believes a little time each week goes a long way.	t	\N	\N	seed117	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
118	Archie Bumblebrook (Member)	member118@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-15 21:00:00-08	2025-12-15 21:00:00-08	f	\N	Plays the tuba in a community band. Curious how far a group of strangers can get.	t	\N	\N	seed118	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
119	Clementine Ruff (Member)	member119@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-16 22:00:00-08	2025-12-16 22:00:00-08	f	\N	Grows far too many tomatoes. Likes a plan with a clear finish line.	t	\N	\N	seed119	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
120	Teddy Merriweather (Member)	member120@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-17 23:00:00-08	2025-12-17 23:00:00-08	f	\N	Knits scarves for the whole street. Here to learn by doing.	t	\N	\N	seed120	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
121	Nell Copperpot (Member)	member121@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-19 00:00:00-08	2025-12-19 00:00:00-08	f	\N	Runs a tiny free library on the corner. Joined to help small efforts add up.	t	\N	\N	seed121	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
122	Bodhi Windlass (Member)	member122@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-20 01:00:00-08	2025-12-20 01:00:00-08	f	\N	Paints murals on fences, with permission. Here because neighbors can do more together.	t	\N	\N	seed122	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
123	Ivy Thimble (Member)	member123@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-21 02:00:00-08	2025-12-21 02:00:00-08	f	\N	Collects maps of places not yet visited. Wants to leave the town tidier than it was found.	t	\N	\N	seed123	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
124	Oscar Grumbleton (Member)	member124@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-21 19:00:00-08	2025-12-21 19:00:00-08	f	\N	Bakes bread for the neighbors on Sundays. Believes a little time each week goes a long way.	t	\N	\N	seed124	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
125	Daisy Lanternhill (Member)	member125@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-22 20:00:00-08	2025-12-22 20:00:00-08	f	\N	Repairs toasters nobody else will touch. Curious how far a group of strangers can get.	t	\N	\N	seed125	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
126	Ferris Wheelwright (Member)	member126@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-23 21:00:00-08	2025-12-23 21:00:00-08	f	\N	Swims in the lake every month of the year. Likes a plan with a clear finish line.	t	\N	\N	seed126	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
127	Margo Dumpling (Member)	member127@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-24 22:00:00-08	2025-12-24 22:00:00-08	f	\N	Teaches chess at the community center. Here to learn by doing.	t	\N	\N	seed127	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
128	Percy Wobblestone (Member)	member128@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-25 23:00:00-08	2025-12-25 23:00:00-08	f	\N	Fixes old bicycles in the garage. Joined to help small efforts add up.	t	\N	\N	seed128	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
129	Lottie Saltmarsh (Member)	member129@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-27 00:00:00-08	2025-12-27 00:00:00-08	f	\N	Keeps a very opinionated sourdough starter. Here because neighbors can do more together.	t	\N	\N	seed129	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
130	Basil Crumbsworth (Member)	member130@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-13 01:00:00-08	2025-12-13 01:00:00-08	f	\N	Counts birds on the morning walk. Wants to leave the town tidier than it was found.	t	\N	\N	seed130	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
131	Olive Pennywhistle (Member)	member131@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-14 02:00:00-08	2025-12-14 02:00:00-08	f	\N	Builds birdhouses out of scrap wood. Believes a little time each week goes a long way.	t	\N	\N	seed131	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
132	Hector Mudlark (Member)	member132@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-14 19:00:00-08	2025-12-14 19:00:00-08	f	\N	Plays the tuba in a community band. Curious how far a group of strangers can get.	t	\N	\N	seed132	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
133	Rosalind Kettle (Member)	member133@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-15 20:00:00-08	2025-12-15 20:00:00-08	f	\N	Grows far too many tomatoes. Likes a plan with a clear finish line.	t	\N	\N	seed133	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
134	Jasper Fizzwick (Member)	member134@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-16 21:00:00-08	2025-12-16 21:00:00-08	f	\N	Knits scarves for the whole street. Here to learn by doing.	t	\N	\N	seed134	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
135	Maisie Haystack (Member)	member135@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-17 22:00:00-08	2025-12-17 22:00:00-08	f	\N	Runs a tiny free library on the corner. Joined to help small efforts add up.	t	\N	\N	seed135	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
136	Cosmo Driftwood (Member)	member136@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-18 23:00:00-08	2025-12-18 23:00:00-08	f	\N	Paints murals on fences, with permission. Here because neighbors can do more together.	t	\N	\N	seed136	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
137	Dot Applegate (Member)	member137@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-20 00:00:00-08	2025-12-20 00:00:00-08	f	\N	Collects maps of places not yet visited. Wants to leave the town tidier than it was found.	t	\N	\N	seed137	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
138	Felix Grimsby (Member)	member138@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-21 01:00:00-08	2025-12-21 01:00:00-08	f	\N	Bakes bread for the neighbors on Sundays. Believes a little time each week goes a long way.	t	\N	\N	seed138	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
139	Greta Honeycomb (Member)	member139@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-22 02:00:00-08	2025-12-22 02:00:00-08	f	\N	Repairs toasters nobody else will touch. Curious how far a group of strangers can get.	t	\N	\N	seed139	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
140	Monty Buttonwood (Member)	member140@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-22 19:00:00-08	2025-12-22 19:00:00-08	f	\N	Swims in the lake every month of the year. Likes a plan with a clear finish line.	t	\N	\N	seed140	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
141	Prue Weatherby (Member)	member141@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-23 20:00:00-08	2025-12-23 20:00:00-08	f	\N	Teaches chess at the community center. Here to learn by doing.	t	\N	\N	seed141	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
142	Stanley Rumbleforth (Member)	member142@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-24 21:00:00-08	2025-12-24 21:00:00-08	f	\N	Fixes old bicycles in the garage. Joined to help small efforts add up.	t	\N	\N	seed142	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
143	Trixie Lamplighter (Member)	member143@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-25 22:00:00-08	2025-12-25 22:00:00-08	f	\N	Keeps a very opinionated sourdough starter. Here because neighbors can do more together.	t	\N	\N	seed143	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
144	Augie Pickering (Member)	member144@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-26 23:00:00-08	2025-12-26 23:00:00-08	f	\N	Counts birds on the morning walk. Wants to leave the town tidier than it was found.	t	\N	\N	seed144	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
145	Beatrix Quillfeather (Member)	member145@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-13 00:00:00-08	2025-12-13 00:00:00-08	f	\N	Builds birdhouses out of scrap wood. Believes a little time each week goes a long way.	t	\N	\N	seed145	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
146	Cyrus Mossbottom (Member)	member146@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-14 01:00:00-08	2025-12-14 01:00:00-08	f	\N	Plays the tuba in a community band. Curious how far a group of strangers can get.	t	\N	\N	seed146	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
147	Delphine Spark (Member)	member147@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-15 02:00:00-08	2025-12-15 02:00:00-08	f	\N	Grows far too many tomatoes. Likes a plan with a clear finish line.	t	\N	\N	seed147	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
148	Edgar Plumtree (Member)	member148@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-15 19:00:00-08	2025-12-15 19:00:00-08	f	\N	Knits scarves for the whole street. Here to learn by doing.	t	\N	\N	seed148	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
149	Frankie Cloudberry (Member)	member149@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-16 20:00:00-08	2025-12-16 20:00:00-08	f	\N	Runs a tiny free library on the corner. Joined to help small efforts add up.	t	\N	\N	seed149	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
150	Gwendolyn Bramble (Member)	member150@example.com	$2b$10$xmfGrvkaIvhgzruAUoRwguo3dCVj1L1Umya1m77gN/qFDsgNcVB0O	2025-12-17 21:00:00-08	2025-12-17 21:00:00-08	f	\N	Paints murals on fences, with permission. Here because neighbors can do more together.	t	\N	\N	seed150	f	\N	t	\N	\N	\N	\N	\N	f	\N	\N	12:00:00	America/Los_Angeles	t	t	public	\N	f	\N	\N	\N	\N	f	\N	\N	\N	f	\N	\N	none	\N	\N	\N	f	\N	\N	\N	\N	0	\N	\N	\N	\N	0	\N	f	\N	t	f	t	f	\N	f
\.


--
-- Data for Name: guest; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.guest (id, "createdAt", "linkedUserId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: form_response; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.form_response (id, "formId", answers, "userId", "visibilityValidatorResults", "deviceType", "publicAnswers", sid, "phDistinctId", "sessionReplayUrl", "createdAt", "guestId", "formSnapshotId", "formulaChoices", "deletedAt", "assignedRow") FROM stdin;
\.


--
-- Data for Name: action_activity; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_activity (id, "actionId", "userId", type, "editableContentId", "declineReason", "isMoral", "outOfTime", "taskFormResponseId", "likesCount", source, "createdAt", "deletedAt", "koraOutputPublic") FROM stdin;
1	9	100	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-15 03:00:00-08	\N	\N
2	10	100	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-15 04:00:00-08	\N	\N
3	11	100	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-14 20:00:00-08	\N	\N
4	72	100	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-15 03:00:00-08	\N	\N
5	100	100	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-08 04:00:00-08	\N	\N
6	101	100	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-14 20:00:00-08	\N	\N
7	102	100	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-01-14 21:00:00-08	\N	\N
8	103	100	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-21 22:00:00-08	\N	\N
9	104	100	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-28 23:00:00-08	\N	\N
10	106	100	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 01:00:00-08	\N	\N
11	9	101	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-17 01:00:00-08	\N	\N
12	10	101	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-17 02:00:00-08	\N	\N
13	11	101	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-17 03:00:00-08	\N	\N
14	72	101	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-17 01:00:00-08	\N	\N
15	100	101	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-09 02:00:00-08	\N	\N
16	101	101	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 03:00:00-08	\N	\N
17	102	101	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 04:00:00-08	\N	\N
18	103	101	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-22 20:00:00-08	\N	\N
19	104	101	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-29 21:00:00-08	\N	\N
20	9	102	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-18 23:00:00-08	\N	\N
21	10	102	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 00:00:00-08	\N	\N
22	11	102	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 01:00:00-08	\N	\N
23	72	102	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-18 23:00:00-08	\N	\N
24	100	102	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-10 00:00:00-08	\N	\N
25	102	102	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 02:00:00-08	\N	\N
26	103	102	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-24 03:00:00-08	\N	\N
27	104	102	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-31 04:00:00-08	\N	\N
28	105	102	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 20:00:00-08	\N	\N
29	107	102	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 22:00:00-08	\N	\N
30	9	103	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 21:00:00-08	\N	\N
31	10	103	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 22:00:00-08	\N	\N
32	11	103	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 23:00:00-08	\N	\N
33	72	103	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 21:00:00-08	\N	\N
34	100	103	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-10 22:00:00-08	\N	\N
35	101	103	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 23:00:00-08	\N	\N
36	103	103	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-25 01:00:00-08	\N	\N
37	104	103	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-01 02:00:00-08	\N	\N
38	9	104	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 04:00:00-08	\N	\N
39	10	104	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 20:00:00-08	\N	\N
40	11	104	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 21:00:00-08	\N	\N
41	72	104	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 04:00:00-08	\N	\N
42	100	104	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-11 20:00:00-08	\N	\N
43	101	104	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 21:00:00-08	\N	\N
44	102	104	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 22:00:00-08	\N	\N
45	103	104	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-25 23:00:00-08	\N	\N
46	104	104	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-02-02 00:00:00-08	\N	\N
47	105	104	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 01:00:00-08	\N	\N
48	9	105	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 02:00:00-08	\N	\N
49	10	105	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 03:00:00-08	\N	\N
50	11	105	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 04:00:00-08	\N	\N
51	72	105	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 02:00:00-08	\N	\N
52	100	105	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-08 03:00:00-08	\N	\N
53	101	105	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-15 04:00:00-08	\N	\N
54	102	105	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-01-14 20:00:00-08	\N	\N
55	103	105	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-21 21:00:00-08	\N	\N
56	104	105	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-28 22:00:00-08	\N	\N
57	106	105	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 00:00:00-08	\N	\N
58	107	105	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 01:00:00-08	\N	\N
59	9	106	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 00:00:00-08	\N	\N
60	10	106	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 01:00:00-08	\N	\N
61	11	106	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 02:00:00-08	\N	\N
62	72	106	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 00:00:00-08	\N	\N
63	100	106	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-09 01:00:00-08	\N	\N
64	101	106	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 02:00:00-08	\N	\N
65	103	106	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-23 04:00:00-08	\N	\N
66	107	106	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 23:00:00-08	\N	\N
67	9	107	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 22:00:00-08	\N	\N
68	10	107	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 23:00:00-08	\N	\N
69	11	107	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 00:00:00-08	\N	\N
70	72	107	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 22:00:00-08	\N	\N
71	100	107	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-09 23:00:00-08	\N	\N
72	101	107	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 00:00:00-08	\N	\N
73	102	107	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 01:00:00-08	\N	\N
74	103	107	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-24 02:00:00-08	\N	\N
75	104	107	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-31 03:00:00-08	\N	\N
76	106	107	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 20:00:00-08	\N	\N
77	107	107	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 21:00:00-08	\N	\N
78	9	108	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 20:00:00-08	\N	\N
79	10	108	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 21:00:00-08	\N	\N
80	11	108	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 22:00:00-08	\N	\N
81	72	108	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 20:00:00-08	\N	\N
82	100	108	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-10 21:00:00-08	\N	\N
83	101	108	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 22:00:00-08	\N	\N
84	102	108	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 23:00:00-08	\N	\N
85	103	108	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-25 00:00:00-08	\N	\N
86	104	108	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-01 01:00:00-08	\N	\N
87	106	108	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 03:00:00-08	\N	\N
88	9	109	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 03:00:00-08	\N	\N
89	10	109	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 04:00:00-08	\N	\N
90	11	109	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-27 20:00:00-08	\N	\N
91	72	109	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 03:00:00-08	\N	\N
92	100	109	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-12 04:00:00-08	\N	\N
93	101	109	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-01-18 20:00:00-08	\N	\N
94	102	109	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 21:00:00-08	\N	\N
95	103	109	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-25 22:00:00-08	\N	\N
96	104	109	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-01 23:00:00-08	\N	\N
97	107	109	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-02-10 02:00:00-08	\N	\N
98	9	110	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 01:00:00-08	\N	\N
99	10	110	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 02:00:00-08	\N	\N
100	11	110	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 03:00:00-08	\N	\N
101	72	110	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 01:00:00-08	\N	\N
102	100	110	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-08 02:00:00-08	\N	\N
103	101	110	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-15 03:00:00-08	\N	\N
104	102	110	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-01-15 04:00:00-08	\N	\N
105	104	110	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-01-28 21:00:00-08	\N	\N
106	105	110	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-08 22:00:00-08	\N	\N
107	107	110	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 00:00:00-08	\N	\N
108	9	111	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 23:00:00-08	\N	\N
109	10	111	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-27 00:00:00-08	\N	\N
110	11	111	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-27 01:00:00-08	\N	\N
111	72	111	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 23:00:00-08	\N	\N
112	100	111	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-09 00:00:00-08	\N	\N
113	101	111	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 01:00:00-08	\N	\N
114	102	111	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 02:00:00-08	\N	\N
115	103	111	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-23 03:00:00-08	\N	\N
116	105	111	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 20:00:00-08	\N	\N
117	107	111	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 22:00:00-08	\N	\N
118	9	112	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 21:00:00-08	\N	\N
119	10	112	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 22:00:00-08	\N	\N
120	11	112	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 23:00:00-08	\N	\N
121	72	112	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 21:00:00-08	\N	\N
122	100	112	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-09 22:00:00-08	\N	\N
123	101	112	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 23:00:00-08	\N	\N
124	102	112	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 00:00:00-08	\N	\N
125	103	112	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-24 01:00:00-08	\N	\N
126	104	112	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-31 02:00:00-08	\N	\N
127	106	112	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 04:00:00-08	\N	\N
128	9	113	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-31 04:00:00-08	\N	\N
129	10	113	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-30 20:00:00-08	\N	\N
130	11	113	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-30 21:00:00-08	\N	\N
131	72	113	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-31 04:00:00-08	\N	\N
132	100	113	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-10 20:00:00-08	\N	\N
133	101	113	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 21:00:00-08	\N	\N
134	103	113	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-24 23:00:00-08	\N	\N
135	104	113	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-02-01 00:00:00-08	\N	\N
136	105	113	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 01:00:00-08	\N	\N
137	107	113	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 03:00:00-08	\N	\N
138	9	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-02 02:00:00-08	\N	\N
139	10	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-02 03:00:00-08	\N	\N
140	11	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-02 04:00:00-08	\N	\N
141	72	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-02 02:00:00-08	\N	\N
142	100	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-12 03:00:00-08	\N	\N
143	101	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-19 04:00:00-08	\N	\N
144	102	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 20:00:00-08	\N	\N
145	103	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-25 21:00:00-08	\N	\N
146	104	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-01 22:00:00-08	\N	\N
147	105	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 23:00:00-08	\N	\N
148	106	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 00:00:00-08	\N	\N
149	107	114	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 01:00:00-08	\N	\N
150	9	115	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-15 00:00:00-08	\N	\N
151	10	115	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-15 01:00:00-08	\N	\N
152	11	115	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-15 02:00:00-08	\N	\N
153	72	115	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-15 00:00:00-08	\N	\N
154	100	115	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-08 01:00:00-08	\N	\N
155	101	115	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-15 02:00:00-08	\N	\N
156	103	115	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-22 04:00:00-08	\N	\N
157	104	115	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-28 20:00:00-08	\N	\N
158	105	115	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-08 21:00:00-08	\N	\N
159	9	116	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-16 22:00:00-08	\N	\N
160	10	116	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-16 23:00:00-08	\N	\N
161	11	116	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-17 00:00:00-08	\N	\N
162	72	116	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-16 22:00:00-08	\N	\N
163	100	116	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-08 23:00:00-08	\N	\N
164	101	116	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 00:00:00-08	\N	\N
165	102	116	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 01:00:00-08	\N	\N
166	103	116	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-23 02:00:00-08	\N	\N
167	104	116	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-30 03:00:00-08	\N	\N
168	9	117	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-18 20:00:00-08	\N	\N
169	10	117	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-18 21:00:00-08	\N	\N
170	11	117	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-18 22:00:00-08	\N	\N
171	72	117	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-18 20:00:00-08	\N	\N
172	100	117	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-09 21:00:00-08	\N	\N
173	101	117	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 22:00:00-08	\N	\N
174	102	117	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 23:00:00-08	\N	\N
175	103	117	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-24 00:00:00-08	\N	\N
176	104	117	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-31 01:00:00-08	\N	\N
177	106	117	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 03:00:00-08	\N	\N
178	107	117	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 04:00:00-08	\N	\N
179	9	118	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 03:00:00-08	\N	\N
180	10	118	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 04:00:00-08	\N	\N
181	11	118	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 20:00:00-08	\N	\N
182	72	118	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 03:00:00-08	\N	\N
183	100	118	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-11 04:00:00-08	\N	\N
184	101	118	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 20:00:00-08	\N	\N
185	102	118	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 21:00:00-08	\N	\N
186	103	118	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-24 22:00:00-08	\N	\N
187	104	118	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-31 23:00:00-08	\N	\N
188	105	118	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 00:00:00-08	\N	\N
189	106	118	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 01:00:00-08	\N	\N
190	107	118	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 02:00:00-08	\N	\N
191	9	119	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 01:00:00-08	\N	\N
192	10	119	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 02:00:00-08	\N	\N
193	11	119	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 03:00:00-08	\N	\N
194	72	119	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 01:00:00-08	\N	\N
195	101	119	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-19 03:00:00-08	\N	\N
196	102	119	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-19 04:00:00-08	\N	\N
197	103	119	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-25 20:00:00-08	\N	\N
198	104	119	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-01 21:00:00-08	\N	\N
199	107	119	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 00:00:00-08	\N	\N
200	9	120	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 23:00:00-08	\N	\N
201	10	120	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 00:00:00-08	\N	\N
202	11	120	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 01:00:00-08	\N	\N
203	72	120	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 23:00:00-08	\N	\N
204	100	120	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-08 00:00:00-08	\N	\N
205	103	120	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-22 03:00:00-08	\N	\N
206	104	120	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-29 04:00:00-08	\N	\N
207	105	120	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-08 20:00:00-08	\N	\N
208	106	120	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-08 21:00:00-08	\N	\N
209	9	121	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 21:00:00-08	\N	\N
210	10	121	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 22:00:00-08	\N	\N
211	11	121	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 23:00:00-08	\N	\N
212	72	121	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 21:00:00-08	\N	\N
213	100	121	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-08 22:00:00-08	\N	\N
214	102	121	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 00:00:00-08	\N	\N
215	103	121	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-23 01:00:00-08	\N	\N
216	104	121	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-30 02:00:00-08	\N	\N
217	105	121	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 03:00:00-08	\N	\N
218	106	121	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 04:00:00-08	\N	\N
219	107	121	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 20:00:00-08	\N	\N
220	9	122	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 04:00:00-08	\N	\N
221	10	122	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 20:00:00-08	\N	\N
222	11	122	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 21:00:00-08	\N	\N
223	72	122	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 04:00:00-08	\N	\N
224	100	122	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-09 20:00:00-08	\N	\N
225	101	122	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 21:00:00-08	\N	\N
226	102	122	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 22:00:00-08	\N	\N
227	103	122	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-23 23:00:00-08	\N	\N
228	104	122	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-31 00:00:00-08	\N	\N
229	105	122	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-02-10 01:00:00-08	\N	\N
230	9	123	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 02:00:00-08	\N	\N
231	10	123	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 03:00:00-08	\N	\N
232	11	123	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 04:00:00-08	\N	\N
233	72	123	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 02:00:00-08	\N	\N
234	100	123	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-11 03:00:00-08	\N	\N
235	101	123	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 04:00:00-08	\N	\N
236	102	123	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 20:00:00-08	\N	\N
237	103	123	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-24 21:00:00-08	\N	\N
238	104	123	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-31 22:00:00-08	\N	\N
239	105	123	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 23:00:00-08	\N	\N
240	107	123	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-02-10 01:00:00-08	\N	\N
241	9	124	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 00:00:00-08	\N	\N
242	10	124	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 01:00:00-08	\N	\N
243	11	124	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 02:00:00-08	\N	\N
244	72	124	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 00:00:00-08	\N	\N
245	100	124	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-12 01:00:00-08	\N	\N
246	101	124	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-19 02:00:00-08	\N	\N
247	102	124	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-19 03:00:00-08	\N	\N
248	103	124	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-26 04:00:00-08	\N	\N
249	104	124	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-01 20:00:00-08	\N	\N
250	105	124	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 21:00:00-08	\N	\N
251	106	124	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 22:00:00-08	\N	\N
252	107	124	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 23:00:00-08	\N	\N
253	9	125	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 22:00:00-08	\N	\N
254	10	125	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 23:00:00-08	\N	\N
255	11	125	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 00:00:00-08	\N	\N
256	72	125	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 22:00:00-08	\N	\N
257	100	125	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-07 23:00:00-08	\N	\N
258	101	125	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-01-15 00:00:00-08	\N	\N
259	102	125	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-15 01:00:00-08	\N	\N
260	103	125	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-22 02:00:00-08	\N	\N
261	104	125	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-29 03:00:00-08	\N	\N
262	106	125	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-08 20:00:00-08	\N	\N
263	9	126	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 20:00:00-08	\N	\N
264	10	126	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 21:00:00-08	\N	\N
265	11	126	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 22:00:00-08	\N	\N
266	72	126	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 20:00:00-08	\N	\N
267	100	126	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-08 21:00:00-08	\N	\N
268	101	126	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-01-15 22:00:00-08	\N	\N
269	102	126	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-15 23:00:00-08	\N	\N
270	103	126	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-23 00:00:00-08	\N	\N
271	104	126	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-30 01:00:00-08	\N	\N
272	107	126	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 04:00:00-08	\N	\N
273	9	127	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-29 03:00:00-08	\N	\N
274	10	127	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-29 04:00:00-08	\N	\N
275	11	127	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-28 20:00:00-08	\N	\N
276	72	127	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-29 03:00:00-08	\N	\N
277	100	127	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-10 04:00:00-08	\N	\N
278	101	127	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 20:00:00-08	\N	\N
279	102	127	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 21:00:00-08	\N	\N
280	103	127	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-23 22:00:00-08	\N	\N
281	104	127	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-30 23:00:00-08	\N	\N
282	106	127	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 01:00:00-08	\N	\N
283	9	128	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-31 01:00:00-08	\N	\N
284	10	128	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-31 02:00:00-08	\N	\N
285	11	128	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-31 03:00:00-08	\N	\N
286	72	128	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-31 01:00:00-08	\N	\N
287	100	128	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-11 02:00:00-08	\N	\N
288	101	128	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-01-18 03:00:00-08	\N	\N
289	102	128	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 04:00:00-08	\N	\N
290	103	128	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-24 20:00:00-08	\N	\N
291	104	128	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-31 21:00:00-08	\N	\N
292	9	129	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-01 23:00:00-08	\N	\N
293	10	129	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-02 00:00:00-08	\N	\N
294	11	129	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-02 01:00:00-08	\N	\N
295	72	129	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-01 23:00:00-08	\N	\N
296	100	129	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-12 00:00:00-08	\N	\N
297	101	129	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-19 01:00:00-08	\N	\N
298	102	129	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-19 02:00:00-08	\N	\N
299	104	129	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-02 04:00:00-08	\N	\N
300	106	129	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 21:00:00-08	\N	\N
301	107	129	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 22:00:00-08	\N	\N
302	9	130	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-14 21:00:00-08	\N	\N
303	10	130	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-14 22:00:00-08	\N	\N
304	11	130	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-14 23:00:00-08	\N	\N
305	72	130	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-14 21:00:00-08	\N	\N
306	100	130	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-07 22:00:00-08	\N	\N
307	101	130	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-14 23:00:00-08	\N	\N
308	103	130	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-22 01:00:00-08	\N	\N
309	104	130	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-29 02:00:00-08	\N	\N
310	105	130	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 03:00:00-08	\N	\N
311	106	130	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 04:00:00-08	\N	\N
312	9	131	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-17 04:00:00-08	\N	\N
313	10	131	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-16 20:00:00-08	\N	\N
314	11	131	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-16 21:00:00-08	\N	\N
315	72	131	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-17 04:00:00-08	\N	\N
316	100	131	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-08 20:00:00-08	\N	\N
317	101	131	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-15 21:00:00-08	\N	\N
318	102	131	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-15 22:00:00-08	\N	\N
319	103	131	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-22 23:00:00-08	\N	\N
320	104	131	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-30 00:00:00-08	\N	\N
321	107	131	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 03:00:00-08	\N	\N
322	9	132	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 02:00:00-08	\N	\N
323	10	132	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 03:00:00-08	\N	\N
324	11	132	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 04:00:00-08	\N	\N
325	72	132	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 02:00:00-08	\N	\N
326	101	132	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 04:00:00-08	\N	\N
327	102	132	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 20:00:00-08	\N	\N
328	103	132	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-23 21:00:00-08	\N	\N
329	104	132	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-30 22:00:00-08	\N	\N
330	107	132	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 01:00:00-08	\N	\N
331	9	133	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 00:00:00-08	\N	\N
332	10	133	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 01:00:00-08	\N	\N
333	11	133	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 02:00:00-08	\N	\N
334	72	133	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 00:00:00-08	\N	\N
335	100	133	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-11 01:00:00-08	\N	\N
336	101	133	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 02:00:00-08	\N	\N
337	102	133	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 03:00:00-08	\N	\N
338	103	133	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-25 04:00:00-08	\N	\N
339	107	133	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 23:00:00-08	\N	\N
340	9	134	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 22:00:00-08	\N	\N
341	10	134	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 23:00:00-08	\N	\N
342	11	134	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 00:00:00-08	\N	\N
343	72	134	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 22:00:00-08	\N	\N
344	101	134	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-19 00:00:00-08	\N	\N
345	104	134	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-02 03:00:00-08	\N	\N
346	107	134	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-02-09 21:00:00-08	\N	\N
347	9	135	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 20:00:00-08	\N	\N
348	10	135	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 21:00:00-08	\N	\N
349	11	135	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 22:00:00-08	\N	\N
350	72	135	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 20:00:00-08	\N	\N
351	101	135	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-14 22:00:00-08	\N	\N
352	102	135	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-14 23:00:00-08	\N	\N
353	103	135	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-22 00:00:00-08	\N	\N
354	104	135	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-29 01:00:00-08	\N	\N
355	106	135	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-02-09 03:00:00-08	\N	\N
356	107	135	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 04:00:00-08	\N	\N
357	9	136	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 03:00:00-08	\N	\N
358	10	136	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 04:00:00-08	\N	\N
359	11	136	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-21 20:00:00-08	\N	\N
360	72	136	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 03:00:00-08	\N	\N
361	100	136	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-09 04:00:00-08	\N	\N
362	101	136	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-15 20:00:00-08	\N	\N
363	102	136	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-15 21:00:00-08	\N	\N
364	103	136	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-22 22:00:00-08	\N	\N
365	104	136	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-29 23:00:00-08	\N	\N
366	105	136	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 00:00:00-08	\N	\N
367	9	137	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 01:00:00-08	\N	\N
368	10	137	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 02:00:00-08	\N	\N
369	11	137	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 03:00:00-08	\N	\N
370	72	137	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 01:00:00-08	\N	\N
371	100	137	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-10 02:00:00-08	\N	\N
372	101	137	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-01-17 03:00:00-08	\N	\N
373	102	137	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 04:00:00-08	\N	\N
374	103	137	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-23 20:00:00-08	\N	\N
375	104	137	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-30 21:00:00-08	\N	\N
376	106	137	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 23:00:00-08	\N	\N
377	107	137	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 00:00:00-08	\N	\N
378	9	138	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 23:00:00-08	\N	\N
379	10	138	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 00:00:00-08	\N	\N
380	11	138	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-26 01:00:00-08	\N	\N
381	72	138	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 23:00:00-08	\N	\N
382	100	138	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-11 00:00:00-08	\N	\N
383	101	138	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 01:00:00-08	\N	\N
384	102	138	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 02:00:00-08	\N	\N
385	103	138	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-25 03:00:00-08	\N	\N
386	104	138	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-01 04:00:00-08	\N	\N
387	105	138	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 20:00:00-08	\N	\N
388	9	139	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-27 21:00:00-08	\N	\N
389	10	139	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-27 22:00:00-08	\N	\N
390	11	139	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-27 23:00:00-08	\N	\N
391	72	139	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-27 21:00:00-08	\N	\N
392	100	139	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-11 22:00:00-08	\N	\N
393	102	139	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-19 00:00:00-08	\N	\N
394	103	139	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-26 01:00:00-08	\N	\N
395	104	139	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-02 02:00:00-08	\N	\N
396	106	139	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 04:00:00-08	\N	\N
397	9	140	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 04:00:00-08	\N	\N
398	10	140	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 20:00:00-08	\N	\N
399	11	140	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-24 21:00:00-08	\N	\N
400	72	140	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-25 04:00:00-08	\N	\N
401	100	140	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-07 20:00:00-08	\N	\N
402	101	140	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-14 21:00:00-08	\N	\N
403	102	140	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-14 22:00:00-08	\N	\N
404	103	140	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-21 23:00:00-08	\N	\N
405	104	140	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-29 00:00:00-08	\N	\N
406	9	141	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-27 02:00:00-08	\N	\N
407	10	141	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-27 03:00:00-08	\N	\N
408	11	141	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-27 04:00:00-08	\N	\N
409	72	141	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-27 02:00:00-08	\N	\N
410	100	141	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-09 03:00:00-08	\N	\N
411	101	141	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 04:00:00-08	\N	\N
412	102	141	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-15 20:00:00-08	\N	\N
413	103	141	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-01-22 21:00:00-08	\N	\N
414	105	141	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 23:00:00-08	\N	\N
415	107	141	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 01:00:00-08	\N	\N
416	9	142	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-29 00:00:00-08	\N	\N
417	10	142	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-29 01:00:00-08	\N	\N
418	11	142	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-29 02:00:00-08	\N	\N
419	72	142	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-29 00:00:00-08	\N	\N
420	100	142	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-10 01:00:00-08	\N	\N
421	101	142	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 02:00:00-08	\N	\N
422	102	142	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 03:00:00-08	\N	\N
423	103	142	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-24 04:00:00-08	\N	\N
424	104	142	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-30 20:00:00-08	\N	\N
425	105	142	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-02-09 21:00:00-08	\N	\N
426	106	142	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 22:00:00-08	\N	\N
427	107	142	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 23:00:00-08	\N	\N
428	9	143	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-30 22:00:00-08	\N	\N
429	10	143	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-30 23:00:00-08	\N	\N
430	11	143	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-31 00:00:00-08	\N	\N
431	72	143	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-30 22:00:00-08	\N	\N
432	100	143	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-10 23:00:00-08	\N	\N
433	101	143	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 00:00:00-08	\N	\N
434	102	143	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 01:00:00-08	\N	\N
435	103	143	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-25 02:00:00-08	\N	\N
436	104	143	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-01 03:00:00-08	\N	\N
437	105	143	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 04:00:00-08	\N	\N
438	107	143	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 21:00:00-08	\N	\N
439	9	144	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-01 20:00:00-08	\N	\N
440	10	144	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-01 21:00:00-08	\N	\N
441	11	144	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-01 22:00:00-08	\N	\N
442	72	144	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-01 20:00:00-08	\N	\N
443	100	144	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-11 21:00:00-08	\N	\N
444	101	144	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 22:00:00-08	\N	\N
445	102	144	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 23:00:00-08	\N	\N
446	103	144	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-26 00:00:00-08	\N	\N
447	104	144	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-02 01:00:00-08	\N	\N
448	106	144	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 03:00:00-08	\N	\N
449	9	145	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-15 03:00:00-08	\N	\N
450	10	145	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-15 04:00:00-08	\N	\N
451	11	145	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-14 20:00:00-08	\N	\N
452	72	145	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-15 03:00:00-08	\N	\N
453	100	145	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-08 04:00:00-08	\N	\N
454	101	145	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-14 20:00:00-08	\N	\N
455	102	145	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-14 21:00:00-08	\N	\N
456	103	145	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-21 22:00:00-08	\N	\N
457	104	145	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-28 23:00:00-08	\N	\N
458	105	145	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 00:00:00-08	\N	\N
459	107	145	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 02:00:00-08	\N	\N
460	9	146	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-17 01:00:00-08	\N	\N
461	10	146	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-17 02:00:00-08	\N	\N
462	11	146	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-17 03:00:00-08	\N	\N
463	72	146	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-17 01:00:00-08	\N	\N
464	100	146	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-09 02:00:00-08	\N	\N
465	101	146	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 03:00:00-08	\N	\N
466	102	146	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-16 04:00:00-08	\N	\N
467	103	146	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-22 20:00:00-08	\N	\N
468	104	146	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-29 21:00:00-08	\N	\N
469	105	146	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-02-09 22:00:00-08	\N	\N
470	106	146	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 23:00:00-08	\N	\N
471	107	146	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 00:00:00-08	\N	\N
472	9	147	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-18 23:00:00-08	\N	\N
473	10	147	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 00:00:00-08	\N	\N
474	11	147	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-19 01:00:00-08	\N	\N
475	72	147	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-18 23:00:00-08	\N	\N
476	100	147	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-10 00:00:00-08	\N	\N
477	101	147	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 01:00:00-08	\N	\N
478	102	147	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-17 02:00:00-08	\N	\N
479	103	147	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-24 03:00:00-08	\N	\N
480	104	147	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-31 04:00:00-08	\N	\N
481	105	147	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 20:00:00-08	\N	\N
482	106	147	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-09 21:00:00-08	\N	\N
483	9	148	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 21:00:00-08	\N	\N
484	10	148	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 22:00:00-08	\N	\N
485	11	148	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 23:00:00-08	\N	\N
486	72	148	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 21:00:00-08	\N	\N
487	100	148	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-10 22:00:00-08	\N	\N
488	102	148	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 00:00:00-08	\N	\N
489	103	148	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-25 01:00:00-08	\N	\N
490	104	148	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-01 02:00:00-08	\N	\N
491	105	148	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 03:00:00-08	\N	\N
492	106	148	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 04:00:00-08	\N	\N
493	9	149	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 04:00:00-08	\N	\N
494	10	149	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 20:00:00-08	\N	\N
495	11	149	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-22 21:00:00-08	\N	\N
496	72	149	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-23 04:00:00-08	\N	\N
497	100	149	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-11 20:00:00-08	\N	\N
498	101	149	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-18 21:00:00-08	\N	\N
499	102	149	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-01-18 22:00:00-08	\N	\N
500	103	149	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-25 23:00:00-08	\N	\N
501	104	149	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-02 00:00:00-08	\N	\N
502	106	149	user_wont_complete	\N	Away for most of this week.	f	t	\N	0	user	2026-02-10 02:00:00-08	\N	\N
503	107	149	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-10 03:00:00-08	\N	\N
504	9	150	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 02:00:00-08	\N	\N
505	10	150	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 03:00:00-08	\N	\N
506	11	150	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 04:00:00-08	\N	\N
507	72	150	user_completed	\N	\N	\N	\N	\N	0	user	2025-12-20 02:00:00-08	\N	\N
508	101	150	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-15 04:00:00-08	\N	\N
509	102	150	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-14 20:00:00-08	\N	\N
510	103	150	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-21 21:00:00-08	\N	\N
511	104	150	user_completed	\N	\N	\N	\N	\N	0	user	2026-01-28 22:00:00-08	\N	\N
512	105	150	user_completed	\N	\N	\N	\N	\N	0	user	2026-02-08 23:00:00-08	\N	\N
\.


--
-- Data for Name: action_activity_comment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_activity_comment (id, content, "createdAt", "updatedAt", deleted, "activityId", "authorId") FROM stdin;
\.


--
-- Data for Name: action_activity_comment_likes_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_activity_comment_likes_user ("actionActivityCommentId", "userId") FROM stdin;
\.


--
-- Data for Name: action_activity_likes_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_activity_likes_user ("actionActivityId", "userId") FROM stdin;
\.


--
-- Data for Name: action_authors_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_authors_user ("actionId", "userId") FROM stdin;
9	100
10	101
11	102
72	100
75	101
100	102
101	100
102	101
103	102
104	100
105	101
106	102
107	100
108	101
\.


--
-- Data for Name: action_cohort_decision; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_cohort_decision (id, "actionId", "userId", included, reason, "resolvedAt", "deletedAt", optional) FROM stdin;
\.


--
-- Data for Name: action_cohort_decision_correction; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_cohort_decision_correction (id, "decisionId", "previousIncluded", "previousReason", "previousResolvedAt", note, "correctedById", "correctedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: action_event; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_event (id, title, description, date, "updatedAt", "actionId", "newStatus", "suiteManaged", "deletedAt") FROM stdin;
14	Members taking action		2025-08-30 15:45:01.287213-07	2025-08-30 15:45:46.065333-07	9	member_action	f	\N
16	Members taking action		2025-08-26 14:05:45.797213-07	2025-09-01 14:06:45.9363-07	10	member_action	f	\N
17	Members taking action		2025-08-15 23:18:45.797213-07	2025-09-08 16:19:45.827871-07	11	member_action	f	\N
157	Members taking action		2026-02-04 14:23:40.556213-08	2026-02-04 14:23:40.657052-08	72	member_action	f	\N
164	Members taking action		2026-02-11 12:08:05.174213-08	2026-02-11 12:08:05.193862-08	75	member_action	f	\N
165	Pending office action		2026-02-18 12:07:58.209213-08	2026-02-11 12:08:05.21664-08	75	office_action	f	\N
1000	Planned		2025-12-31 03:00:00-08	2025-12-27 10:00:00-08	100	planned	f	\N
1001	Members taking action		2026-01-07 03:00:00-08	2025-12-27 10:00:00-08	100	member_action	f	\N
1002	Pending office action		2026-01-14 03:00:00-08	2025-12-27 10:00:00-08	100	office_action	f	\N
1003	Action completed		2026-01-16 03:00:00-08	2025-12-27 10:00:00-08	100	completed	f	\N
1004	Planned		2026-01-07 03:00:00-08	2025-12-27 10:00:00-08	101	planned	f	\N
1005	Members taking action		2026-01-14 03:00:00-08	2025-12-27 10:00:00-08	101	member_action	f	\N
1006	Pending office action		2026-01-21 03:00:00-08	2025-12-27 10:00:00-08	101	office_action	f	\N
1007	Action completed		2026-01-23 03:00:00-08	2025-12-27 10:00:00-08	101	completed	f	\N
1008	Planned		2026-01-07 03:00:00-08	2025-12-27 10:00:00-08	102	planned	f	\N
1009	Members taking action		2026-01-14 03:00:00-08	2025-12-27 10:00:00-08	102	member_action	f	\N
1010	Pending office action		2026-01-21 03:00:00-08	2025-12-27 10:00:00-08	102	office_action	f	\N
1011	Action completed		2026-01-23 03:00:00-08	2025-12-27 10:00:00-08	102	completed	f	\N
1012	Planned		2026-01-14 03:00:00-08	2025-12-27 10:00:00-08	103	planned	f	\N
1013	Members taking action		2026-01-21 03:00:00-08	2025-12-27 10:00:00-08	103	member_action	f	\N
1014	Pending office action		2026-01-28 03:00:00-08	2025-12-27 10:00:00-08	103	office_action	f	\N
1015	Action completed		2026-01-30 03:00:00-08	2025-12-27 10:00:00-08	103	completed	f	\N
1016	Planned		2026-01-21 03:00:00-08	2025-12-27 10:00:00-08	104	planned	f	\N
1017	Members taking action		2026-01-28 03:00:00-08	2025-12-27 10:00:00-08	104	member_action	f	\N
1018	Pending office action		2026-02-04 03:00:00-08	2025-12-27 10:00:00-08	104	office_action	f	\N
1019	Action completed		2026-02-06 03:00:00-08	2025-12-27 10:00:00-08	104	completed	f	\N
1020	Planned		2026-02-01 03:00:00-08	2025-12-27 10:00:00-08	105	planned	f	\N
1021	Members taking action		2026-02-08 03:00:00-08	2025-12-27 10:00:00-08	105	member_action	f	\N
1022	Pending office action		2026-02-15 03:00:00-08	2025-12-27 10:00:00-08	105	office_action	f	\N
1023	Planned		2026-02-01 03:00:00-08	2025-12-27 10:00:00-08	106	planned	f	\N
1024	Members taking action		2026-02-08 03:00:00-08	2025-12-27 10:00:00-08	106	member_action	f	\N
1025	Pending office action		2026-02-15 03:00:00-08	2025-12-27 10:00:00-08	106	office_action	f	\N
1026	Planned		2026-02-01 03:00:00-08	2025-12-27 10:00:00-08	107	planned	f	\N
1027	Members taking action		2026-02-08 03:00:00-08	2025-12-27 10:00:00-08	107	member_action	f	\N
1028	Pending office action		2026-02-15 03:00:00-08	2025-12-27 10:00:00-08	107	office_action	f	\N
1029	Planned		2026-02-08 03:00:00-08	2025-12-27 10:00:00-08	108	planned	f	\N
1030	Members taking action		2026-02-15 03:00:00-08	2025-12-27 10:00:00-08	108	member_action	f	\N
1031	Pending office action		2026-02-22 03:00:00-08	2025-12-27 10:00:00-08	108	office_action	f	\N
\.


--
-- Data for Name: tag; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tag (name, description, "publicDisplayName", "createdAt", "updatedAt", id, "deletedAt") FROM stdin;
non-US	tag for non-US-based members	\N	2026-01-22 12:43:48.032414-08	2026-01-22 12:43:48.032414-08	17b76614-3266-4aa4-87c8-2f29516253c1	\N
\.


--
-- Data for Name: action_update; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_update (id, title, date, "visibleAt", "notifyType", "actionId", "associatedEventId", "shortNotifString", "tagId", "schemaSnapshotId", "notifiedAt", "notificationMode", "recognitionPreparedAt", "notificationHeldReason", "deletedAt", "splitCollectiveResult", "nonCompleterResult", "uninvolvedResult", "cardImage") FROM stdin;
100	Members filled 64 bags of litter	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	all_members	100	1003	Members filled 64 bags of litter in one week.	\N	2000	2026-01-16 04:00:00-08	legacy	\N	\N	\N	f	\N	\N	\N
101	Members signed up for 18 new library cards	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	all_members	101	1007	18 members got their first library card this week.	\N	2001	2026-01-23 04:00:00-08	legacy	\N	\N	\N	f	\N	\N	\N
103	One in three fridges was set colder than needed	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	all_members	103	1015	One in three members' fridges was set colder than needed.	\N	2003	2026-01-30 04:00:00-08	legacy	\N	\N	\N	f	\N	\N	\N
104	Most members' utilities offer a rain barrel rebate	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	all_members	104	1019	Members found rebates averaging $45.	\N	2004	2026-02-06 04:00:00-08	legacy	\N	\N	\N	f	\N	\N	\N
\.


--
-- Data for Name: post; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.post (id, title, "authorId", "actionId", "createdAt", "updatedAt", deleted, pinned, "editableContentId", "visibleAt", "qaMode", "expertLabel", "notifyForReplies", "showClusterTags", "deletedAt") FROM stdin;
100	Welcome, and how the forum works	100	\N	2026-01-02 01:00:00-08	2026-01-02 01:00:00-08	f	t	1000	2026-01-02 01:00:00-08	f	\N	f	f	\N
101	Street sweep: share your strangest find	109	\N	2026-01-09 01:00:00-08	2026-01-09 01:00:00-08	f	f	1005	2026-01-09 01:00:00-08	f	\N	f	f	\N
102	Book recommendations thread	116	\N	2026-01-16 01:00:00-08	2026-01-16 01:00:00-08	f	f	1011	2026-01-16 01:00:00-08	f	\N	f	f	\N
103	Fridge results: colder isn't better	101	\N	2026-01-24 01:00:00-08	2026-01-24 01:00:00-08	f	f	1015	2026-01-24 01:00:00-08	f	\N	f	f	\N
104	Ideas for next month's project	105	\N	2026-02-09 01:00:00-08	2026-02-09 01:00:00-08	f	f	1019	2026-02-09 01:00:00-08	f	\N	f	f	\N
\.


--
-- Data for Name: post_tag; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.post_tag (id, "postId", name, "sortOrder", "deletedAt") FROM stdin;
\.


--
-- Data for Name: comment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.comment (id, "authorId", "parentObjectType", "parentObjectId", deleted, "updatedAt", "parentId", pinned, "editableContentId", "likesCount", "createdAt", "tagId", "deletedAt") FROM stdin;
1000	108	post	100	f	2026-01-02 13:00:00-08	\N	f	1001	5	2026-01-02 13:00:00-08	\N	\N
1001	112	post	100	f	2026-01-03 01:00:00-08	\N	f	1002	4	2026-01-03 01:00:00-08	\N	\N
1002	100	post	100	f	2026-01-03 13:00:00-08	1001	f	1003	5	2026-01-03 13:00:00-08	\N	\N
1003	120	post	100	f	2026-01-04 01:00:00-08	\N	f	1004	5	2026-01-04 01:00:00-08	\N	\N
1004	114	post	101	f	2026-01-09 13:00:00-08	\N	f	1006	4	2026-01-09 13:00:00-08	\N	\N
1005	122	post	101	f	2026-01-10 01:00:00-08	\N	f	1007	5	2026-01-10 01:00:00-08	\N	\N
1006	109	post	101	f	2026-01-10 13:00:00-08	1004	f	1008	5	2026-01-10 13:00:00-08	\N	\N
1007	131	post	101	f	2026-01-11 01:00:00-08	\N	f	1009	4	2026-01-11 01:00:00-08	\N	\N
1008	103	post	101	f	2026-01-11 13:00:00-08	1007	f	1010	5	2026-01-11 13:00:00-08	\N	\N
1009	125	post	102	f	2026-01-16 13:00:00-08	\N	f	1012	5	2026-01-16 13:00:00-08	\N	\N
1010	140	post	102	f	2026-01-17 01:00:00-08	\N	f	1013	3	2026-01-17 01:00:00-08	\N	\N
1011	118	post	102	f	2026-01-17 13:00:00-08	1009	f	1014	5	2026-01-17 13:00:00-08	\N	\N
1012	111	post	103	f	2026-01-24 13:00:00-08	\N	f	1016	4	2026-01-24 13:00:00-08	\N	\N
1013	127	post	103	f	2026-01-25 01:00:00-08	\N	f	1017	5	2026-01-25 01:00:00-08	\N	\N
1014	104	post	103	f	2026-01-25 13:00:00-08	1013	f	1018	5	2026-01-25 13:00:00-08	\N	\N
1015	130	post	104	f	2026-02-09 08:48:00-08	\N	f	1020	4	2026-02-09 08:48:00-08	\N	\N
1016	144	post	104	f	2026-02-09 16:36:00-08	\N	f	1021	5	2026-02-09 16:36:00-08	\N	\N
1017	107	post	104	f	2026-02-10 00:24:00-08	1016	f	1022	5	2026-02-10 00:24:00-08	\N	\N
1018	136	post	104	f	2026-02-10 08:12:00-08	\N	f	1023	4	2026-02-10 08:12:00-08	\N	\N
\.


--
-- Data for Name: community_invite; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.community_invite (id, status, "createdAt", "updatedAt", "invitingUserId", "invitedUserId", "communityId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: contract_event; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.contract_event (id, type, date, "updatedAt", automatic, "userId", "autoSuspendKey", "signedName", "contractId", "viaTaskForm", "deletedAt") FROM stdin;
1	signed	2025-12-13 10:00:00-08	2025-12-27 10:00:00-08	f	100	\N	\N	1	f	\N
2	signed	2025-12-14 10:00:00-08	2025-12-27 10:00:00-08	f	101	\N	\N	1	f	\N
3	signed	2025-12-15 10:00:00-08	2025-12-27 10:00:00-08	f	102	\N	\N	1	f	\N
4	signed	2025-12-16 10:00:00-08	2025-12-27 10:00:00-08	f	103	\N	\N	1	f	\N
5	signed	2025-12-17 10:00:00-08	2025-12-27 10:00:00-08	f	104	\N	\N	1	f	\N
6	signed	2025-12-18 10:00:00-08	2025-12-27 10:00:00-08	f	105	\N	\N	1	f	\N
7	signed	2025-12-19 10:00:00-08	2025-12-27 10:00:00-08	f	106	\N	\N	1	f	\N
8	signed	2025-12-20 10:00:00-08	2025-12-27 10:00:00-08	f	107	\N	\N	1	f	\N
9	signed	2025-12-21 10:00:00-08	2025-12-27 10:00:00-08	f	108	\N	\N	1	f	\N
10	signed	2025-12-22 10:00:00-08	2025-12-27 10:00:00-08	f	109	\N	\N	1	f	\N
11	signed	2025-12-23 10:00:00-08	2025-12-27 10:00:00-08	f	110	\N	\N	1	f	\N
12	signed	2025-12-24 10:00:00-08	2025-12-27 10:00:00-08	f	111	\N	\N	1	f	\N
13	signed	2025-12-25 10:00:00-08	2025-12-27 10:00:00-08	f	112	\N	\N	1	f	\N
14	signed	2025-12-26 10:00:00-08	2025-12-27 10:00:00-08	f	113	\N	\N	1	f	\N
15	signed	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	f	114	\N	\N	1	f	\N
16	signed	2025-12-13 10:00:00-08	2025-12-27 10:00:00-08	f	115	\N	\N	1	f	\N
17	signed	2025-12-14 10:00:00-08	2025-12-27 10:00:00-08	f	116	\N	\N	1	f	\N
18	signed	2025-12-15 10:00:00-08	2025-12-27 10:00:00-08	f	117	\N	\N	1	f	\N
19	signed	2025-12-16 10:00:00-08	2025-12-27 10:00:00-08	f	118	\N	\N	1	f	\N
20	signed	2025-12-17 10:00:00-08	2025-12-27 10:00:00-08	f	119	\N	\N	1	f	\N
21	signed	2025-12-18 10:00:00-08	2025-12-27 10:00:00-08	f	120	\N	\N	1	f	\N
22	signed	2025-12-19 10:00:00-08	2025-12-27 10:00:00-08	f	121	\N	\N	1	f	\N
23	signed	2025-12-20 10:00:00-08	2025-12-27 10:00:00-08	f	122	\N	\N	1	f	\N
24	signed	2025-12-21 10:00:00-08	2025-12-27 10:00:00-08	f	123	\N	\N	1	f	\N
25	signed	2025-12-22 10:00:00-08	2025-12-27 10:00:00-08	f	124	\N	\N	1	f	\N
26	signed	2025-12-23 10:00:00-08	2025-12-27 10:00:00-08	f	125	\N	\N	1	f	\N
27	signed	2025-12-24 10:00:00-08	2025-12-27 10:00:00-08	f	126	\N	\N	1	f	\N
28	signed	2025-12-25 10:00:00-08	2025-12-27 10:00:00-08	f	127	\N	\N	1	f	\N
29	signed	2025-12-26 10:00:00-08	2025-12-27 10:00:00-08	f	128	\N	\N	1	f	\N
30	signed	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	f	129	\N	\N	1	f	\N
31	signed	2025-12-13 10:00:00-08	2025-12-27 10:00:00-08	f	130	\N	\N	1	f	\N
32	signed	2025-12-14 10:00:00-08	2025-12-27 10:00:00-08	f	131	\N	\N	1	f	\N
33	signed	2025-12-15 10:00:00-08	2025-12-27 10:00:00-08	f	132	\N	\N	1	f	\N
34	signed	2025-12-16 10:00:00-08	2025-12-27 10:00:00-08	f	133	\N	\N	1	f	\N
35	signed	2025-12-17 10:00:00-08	2025-12-27 10:00:00-08	f	134	\N	\N	1	f	\N
36	signed	2025-12-18 10:00:00-08	2025-12-27 10:00:00-08	f	135	\N	\N	1	f	\N
37	signed	2025-12-19 10:00:00-08	2025-12-27 10:00:00-08	f	136	\N	\N	1	f	\N
38	signed	2025-12-20 10:00:00-08	2025-12-27 10:00:00-08	f	137	\N	\N	1	f	\N
39	signed	2025-12-21 10:00:00-08	2025-12-27 10:00:00-08	f	138	\N	\N	1	f	\N
40	signed	2025-12-22 10:00:00-08	2025-12-27 10:00:00-08	f	139	\N	\N	1	f	\N
41	signed	2025-12-23 10:00:00-08	2025-12-27 10:00:00-08	f	140	\N	\N	1	f	\N
42	signed	2025-12-24 10:00:00-08	2025-12-27 10:00:00-08	f	141	\N	\N	1	f	\N
43	signed	2025-12-25 10:00:00-08	2025-12-27 10:00:00-08	f	142	\N	\N	1	f	\N
44	signed	2025-12-26 10:00:00-08	2025-12-27 10:00:00-08	f	143	\N	\N	1	f	\N
45	signed	2025-12-27 10:00:00-08	2025-12-27 10:00:00-08	f	144	\N	\N	1	f	\N
46	signed	2025-12-13 10:00:00-08	2025-12-27 10:00:00-08	f	145	\N	\N	1	f	\N
47	signed	2025-12-14 10:00:00-08	2025-12-27 10:00:00-08	f	146	\N	\N	1	f	\N
48	signed	2025-12-15 10:00:00-08	2025-12-27 10:00:00-08	f	147	\N	\N	1	f	\N
49	signed	2025-12-16 10:00:00-08	2025-12-27 10:00:00-08	f	148	\N	\N	1	f	\N
50	signed	2025-12-17 10:00:00-08	2025-12-27 10:00:00-08	f	149	\N	\N	1	f	\N
51	signed	2025-12-18 10:00:00-08	2025-12-27 10:00:00-08	f	150	\N	\N	1	f	\N
\.


--
-- Data for Name: mms; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mms (id, "to", "from", body, status, "twilioSid", "errorMessage", "createdAt", "updatedAt", "errorCode", cid, "clickedLink", "deletedAt", direction, keyword, "sentById", "handledEventId") FROM stdin;
\.


--
-- Data for Name: waitlist_link; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist_link (id, code, "organizationId", channel, "publishedAt", "archivedAt", "createdAt", "showReferralMessage", "deletedAt") FROM stdin;
\.


--
-- Data for Name: waitlist_entry; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist_entry (id, name, email, reason, "committedAt", code, "organizationId", "sourceLinkId", "referrerId", "mobilizedAt", "unsubscribedAt", "createdAt", "unsubscribeToken", "spamStatus", "phoneNumber", "deletedAt", "nonprofitNominations") FROM stdin;
\.


--
-- Data for Name: onetime_invite; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.onetime_invite (id, invitee, code, "invitingUserId", "createdAt", "communityId", status, "inviteeDescription", "deletedAt", info, "usedAt", "organizationId", "waitlistEntryId") FROM stdin;
\.


--
-- Data for Name: notification; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notification (id, category, message, "webAppLocation", "mobileAppLocation", "createdAt", "updatedAt", "userId", "actionUpdateId", "groupingKey", "groupingCount", "commentId", "sendTime", "targetContent", "onetimeInviteId", "readAt", "shouldPush", "pushDispatchedAt", "pushClaimedBy", "pushClaimedAt", priority, "communityInviteId", cid, format, content, "deletedAt", visible, "reinstatedSuspensionId") FROM stdin;
1	forum_reply	New reply from Gilbert Pebbleton (Member)	/forum/post/100?replyId=1000	/forum/post/100?replyId=1000	2026-01-02 13:00:00-08	2026-01-02 13:00:00-08	100	\N	\N	\N	1000	2026-01-02 13:00:00-08	\N	\N	2026-01-02 13:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
2	forum_reply	New reply from Milo Featherby (Member)	/forum/post/100?replyId=1001	/forum/post/100?replyId=1001	2026-01-03 01:00:00-08	2026-01-03 01:00:00-08	100	\N	\N	\N	1001	2026-01-03 01:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
3	forum_reply	New reply from Ana Ortiz (Admin)	/forum/post/100?replyId=1002	/forum/post/100?replyId=1002	2026-01-03 13:00:00-08	2026-01-03 13:00:00-08	112	\N	\N	\N	1002	2026-01-03 13:00:00-08	\N	\N	2026-01-03 13:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
4	forum_reply	New reply from Teddy Merriweather (Member)	/forum/post/100?replyId=1003	/forum/post/100?replyId=1003	2026-01-04 01:00:00-08	2026-01-04 01:00:00-08	100	\N	\N	\N	1003	2026-01-04 01:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
5	forum_reply	New reply from Fennel Brightwater (Member)	/forum/post/101?replyId=1004	/forum/post/101?replyId=1004	2026-01-09 13:00:00-08	2026-01-09 13:00:00-08	109	\N	\N	\N	1004	2026-01-09 13:00:00-08	\N	\N	2026-01-09 13:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
6	forum_reply	New reply from Bodhi Windlass (Member)	/forum/post/101?replyId=1005	/forum/post/101?replyId=1005	2026-01-10 01:00:00-08	2026-01-10 01:00:00-08	109	\N	\N	\N	1005	2026-01-10 01:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
7	forum_reply	New reply from Lulu Fernwhistle (Member)	/forum/post/101?replyId=1006	/forum/post/101?replyId=1006	2026-01-10 13:00:00-08	2026-01-10 13:00:00-08	114	\N	\N	\N	1006	2026-01-10 13:00:00-08	\N	\N	2026-01-10 13:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
8	forum_reply	New reply from Olive Pennywhistle (Member)	/forum/post/101?replyId=1007	/forum/post/101?replyId=1007	2026-01-11 01:00:00-08	2026-01-11 01:00:00-08	109	\N	\N	\N	1007	2026-01-11 01:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
9	forum_reply	New reply from Pip Marigold (Leader)	/forum/post/101?replyId=1008	/forum/post/101?replyId=1008	2026-01-11 13:00:00-08	2026-01-11 13:00:00-08	131	\N	\N	\N	1008	2026-01-11 13:00:00-08	\N	\N	2026-01-11 13:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
10	forum_reply	New reply from Daisy Lanternhill (Member)	/forum/post/102?replyId=1009	/forum/post/102?replyId=1009	2026-01-16 13:00:00-08	2026-01-16 13:00:00-08	116	\N	\N	\N	1009	2026-01-16 13:00:00-08	\N	\N	2026-01-16 13:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
11	forum_reply	New reply from Monty Buttonwood (Member)	/forum/post/102?replyId=1010	/forum/post/102?replyId=1010	2026-01-17 01:00:00-08	2026-01-17 01:00:00-08	116	\N	\N	\N	1010	2026-01-17 01:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
12	forum_reply	New reply from Archie Bumblebrook (Member)	/forum/post/102?replyId=1011	/forum/post/102?replyId=1011	2026-01-17 13:00:00-08	2026-01-17 13:00:00-08	125	\N	\N	\N	1011	2026-01-17 13:00:00-08	\N	\N	2026-01-17 13:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
13	forum_reply	New reply from Hazel Nutley (Member)	/forum/post/103?replyId=1012	/forum/post/103?replyId=1012	2026-01-24 13:00:00-08	2026-01-24 13:00:00-08	101	\N	\N	\N	1012	2026-01-24 13:00:00-08	\N	\N	2026-01-24 13:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
14	forum_reply	New reply from Margo Dumpling (Member)	/forum/post/103?replyId=1013	/forum/post/103?replyId=1013	2026-01-25 01:00:00-08	2026-01-25 01:00:00-08	101	\N	\N	\N	1013	2026-01-25 01:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
15	forum_reply	New reply from Otto Bramblecrest (Leader)	/forum/post/103?replyId=1014	/forum/post/103?replyId=1014	2026-01-25 13:00:00-08	2026-01-25 13:00:00-08	127	\N	\N	\N	1014	2026-01-25 13:00:00-08	\N	\N	2026-01-25 13:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
16	forum_reply	New reply from Basil Crumbsworth (Member)	/forum/post/104?replyId=1015	/forum/post/104?replyId=1015	2026-02-09 08:48:00-08	2026-02-09 08:48:00-08	105	\N	\N	\N	1015	2026-02-09 08:48:00-08	\N	\N	2026-02-09 08:48:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
17	forum_reply	New reply from Augie Pickering (Member)	/forum/post/104?replyId=1016	/forum/post/104?replyId=1016	2026-02-09 16:36:00-08	2026-02-09 16:36:00-08	105	\N	\N	\N	1016	2026-02-09 16:36:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
18	forum_reply	New reply from Mabel Sprocket (Leader)	/forum/post/104?replyId=1017	/forum/post/104?replyId=1017	2026-02-10 00:24:00-08	2026-02-10 00:24:00-08	144	\N	\N	\N	1017	2026-02-10 00:24:00-08	\N	\N	2026-02-10 00:24:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
19	forum_reply	New reply from Cosmo Driftwood (Member)	/forum/post/104?replyId=1018	/forum/post/104?replyId=1018	2026-02-10 08:12:00-08	2026-02-10 08:12:00-08	105	\N	\N	\N	1018	2026-02-10 08:12:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
20	friend_request	Ana Ortiz (Admin) wants to be friends	/member/100	\N	2026-01-02 06:00:00-08	2026-01-02 06:00:00-08	103	\N	\N	\N	\N	2026-01-02 06:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
21	friend_request	Frankie Cloudberry (Member) wants to be friends	/member/149	\N	2026-01-03 01:12:00-08	2026-01-03 01:12:00-08	135	\N	\N	\N	\N	2026-01-03 01:12:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
22	friend_request	Ferris Wheelwright (Member) wants to be friends	/member/126	\N	2026-01-03 20:24:00-08	2026-01-03 20:24:00-08	120	\N	\N	\N	\N	2026-01-03 20:24:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
23	friend_request	Ivy Thimble (Member) wants to be friends	/member/123	\N	2026-01-04 15:36:00-08	2026-01-04 15:36:00-08	112	\N	\N	\N	\N	2026-01-04 15:36:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
24	friend_request	Percy Wobblestone (Member) wants to be friends	/member/128	\N	2026-01-05 10:48:00-08	2026-01-05 10:48:00-08	137	\N	\N	\N	\N	2026-01-05 10:48:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
25	friend_request	Poppy Larkspur (Member) wants to be friends	/member/113	\N	2026-01-06 06:00:00-08	2026-01-06 06:00:00-08	107	\N	\N	\N	\N	2026-01-06 06:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
26	friend_request_accepted	Ferris Wheelwright (Member) accepted your friend request	/member/126	\N	2026-01-07 01:12:00-08	2026-01-07 01:12:00-08	138	\N	\N	\N	\N	2026-01-07 01:12:00-08	\N	\N	2026-01-07 01:12:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
27	friend_request_accepted	Archie Bumblebrook (Member) accepted your friend request	/member/118	\N	2026-01-07 20:24:00-08	2026-01-07 20:24:00-08	110	\N	\N	\N	\N	2026-01-07 20:24:00-08	\N	\N	2026-01-07 20:24:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
28	friend_request_accepted	Margo Dumpling (Member) accepted your friend request	/member/127	\N	2026-01-08 15:36:00-08	2026-01-08 15:36:00-08	114	\N	\N	\N	\N	2026-01-08 15:36:00-08	\N	\N	2026-01-08 15:36:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
29	friend_request_accepted	Frankie Cloudberry (Member) accepted your friend request	/member/149	\N	2026-01-09 10:48:00-08	2026-01-09 10:48:00-08	115	\N	\N	\N	\N	2026-01-09 10:48:00-08	\N	\N	2026-01-09 10:48:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
30	friend_request_accepted	Augie Pickering (Member) accepted your friend request	/member/144	\N	2026-01-10 06:00:00-08	2026-01-10 06:00:00-08	112	\N	\N	\N	\N	2026-01-10 06:00:00-08	\N	\N	2026-01-10 06:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
31	friend_request_accepted	Mabel Sprocket (Leader) accepted your friend request	/member/107	\N	2026-01-11 01:12:00-08	2026-01-11 01:12:00-08	109	\N	\N	\N	\N	2026-01-11 01:12:00-08	\N	\N	2026-01-11 01:12:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
32	friend_request_accepted	Fennel Brightwater (Member) accepted your friend request	/member/114	\N	2026-01-11 20:24:00-08	2026-01-11 20:24:00-08	107	\N	\N	\N	\N	2026-01-11 20:24:00-08	\N	\N	2026-01-11 20:24:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
33	friend_request_accepted	Felix Grimsby (Member) accepted your friend request	/member/138	\N	2026-01-12 15:36:00-08	2026-01-12 15:36:00-08	127	\N	\N	\N	\N	2026-01-12 15:36:00-08	\N	\N	2026-01-12 15:36:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
34	friend_request_accepted	Cyrus Mossbottom (Member) accepted your friend request	/member/146	\N	2026-01-13 10:48:00-08	2026-01-13 10:48:00-08	103	\N	\N	\N	\N	2026-01-13 10:48:00-08	\N	\N	2026-01-13 10:48:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
35	friend_request_accepted	Olive Pennywhistle (Member) accepted your friend request	/member/131	\N	2026-01-14 06:00:00-08	2026-01-14 06:00:00-08	128	\N	\N	\N	\N	2026-01-14 06:00:00-08	\N	\N	2026-01-14 06:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
36	friend_request_accepted	Frankie Cloudberry (Member) accepted your friend request	/member/149	\N	2026-01-15 01:12:00-08	2026-01-15 01:12:00-08	134	\N	\N	\N	\N	2026-01-15 01:12:00-08	\N	\N	2026-01-15 01:12:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
37	friend_request_accepted	Cyrus Mossbottom (Member) accepted your friend request	/member/146	\N	2026-01-15 20:24:00-08	2026-01-15 20:24:00-08	131	\N	\N	\N	\N	2026-01-15 20:24:00-08	\N	\N	2026-01-15 20:24:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
38	friend_request_accepted	Wren Fiddlesworth (Admin) accepted your friend request	/member/102	\N	2026-01-16 15:36:00-08	2026-01-16 15:36:00-08	142	\N	\N	\N	\N	2026-01-16 15:36:00-08	\N	\N	2026-01-16 15:36:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
39	friend_request_accepted	Archie Bumblebrook (Member) accepted your friend request	/member/118	\N	2026-01-17 10:48:00-08	2026-01-17 10:48:00-08	108	\N	\N	\N	\N	2026-01-17 10:48:00-08	\N	\N	2026-01-17 10:48:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
40	friend_request_accepted	Barnaby Quill (Admin) accepted your friend request	/member/101	\N	2026-01-18 06:00:00-08	2026-01-18 06:00:00-08	121	\N	\N	\N	\N	2026-01-18 06:00:00-08	\N	\N	2026-01-18 06:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
41	friend_request_accepted	Greta Honeycomb (Member) accepted your friend request	/member/139	\N	2026-01-19 01:12:00-08	2026-01-19 01:12:00-08	104	\N	\N	\N	\N	2026-01-19 01:12:00-08	\N	\N	2026-01-19 01:12:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
42	friend_request_accepted	Nell Copperpot (Member) accepted your friend request	/member/121	\N	2026-01-19 20:24:00-08	2026-01-19 20:24:00-08	118	\N	\N	\N	\N	2026-01-19 20:24:00-08	\N	\N	2026-01-19 20:24:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
43	friend_request_accepted	Edgar Plumtree (Member) accepted your friend request	/member/148	\N	2026-01-20 15:36:00-08	2026-01-20 15:36:00-08	123	\N	\N	\N	\N	2026-01-20 15:36:00-08	\N	\N	2026-01-20 15:36:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
44	friend_request_accepted	Archie Bumblebrook (Member) accepted your friend request	/member/118	\N	2026-01-21 10:48:00-08	2026-01-21 10:48:00-08	116	\N	\N	\N	\N	2026-01-21 10:48:00-08	\N	\N	2026-01-21 10:48:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
45	friend_request_accepted	Rufus Tinkerton (Leader) accepted your friend request	/member/106	\N	2026-01-22 06:00:00-08	2026-01-22 06:00:00-08	107	\N	\N	\N	\N	2026-01-22 06:00:00-08	\N	\N	2026-01-22 06:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
46	friend_request_accepted	Rocco Puddlefoot (Member) accepted your friend request	/member/116	\N	2026-01-23 01:12:00-08	2026-01-23 01:12:00-08	146	\N	\N	\N	\N	2026-01-23 01:12:00-08	\N	\N	2026-01-23 01:12:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
47	friend_request_accepted	Hector Mudlark (Member) accepted your friend request	/member/132	\N	2026-01-23 20:24:00-08	2026-01-23 20:24:00-08	109	\N	\N	\N	\N	2026-01-23 20:24:00-08	\N	\N	2026-01-23 20:24:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
48	friend_request_accepted	Wren Fiddlesworth (Admin) accepted your friend request	/member/102	\N	2026-01-24 15:36:00-08	2026-01-24 15:36:00-08	117	\N	\N	\N	\N	2026-01-24 15:36:00-08	\N	\N	2026-01-24 15:36:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
49	friend_request_accepted	Cyrus Mossbottom (Member) accepted your friend request	/member/146	\N	2026-01-25 10:48:00-08	2026-01-25 10:48:00-08	134	\N	\N	\N	\N	2026-01-25 10:48:00-08	\N	\N	2026-01-25 10:48:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
50	friend_request_accepted	Stanley Rumbleforth (Member) accepted your friend request	/member/142	\N	2026-01-26 06:00:00-08	2026-01-26 06:00:00-08	127	\N	\N	\N	\N	2026-01-26 06:00:00-08	\N	\N	2026-01-26 06:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
51	friend_request_accepted	Cyrus Mossbottom (Member) accepted your friend request	/member/146	\N	2026-01-27 01:12:00-08	2026-01-27 01:12:00-08	133	\N	\N	\N	\N	2026-01-27 01:12:00-08	\N	\N	2026-01-27 01:12:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
52	friend_request_accepted	Margo Dumpling (Member) accepted your friend request	/member/127	\N	2026-01-27 20:24:00-08	2026-01-27 20:24:00-08	105	\N	\N	\N	\N	2026-01-27 20:24:00-08	\N	\N	2026-01-27 20:24:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
53	friend_request_accepted	Beatrix Quillfeather (Member) accepted your friend request	/member/145	\N	2026-01-28 15:36:00-08	2026-01-28 15:36:00-08	133	\N	\N	\N	\N	2026-01-28 15:36:00-08	\N	\N	2026-01-28 15:36:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
54	friend_request_accepted	Stanley Rumbleforth (Member) accepted your friend request	/member/142	\N	2026-01-29 10:48:00-08	2026-01-29 10:48:00-08	148	\N	\N	\N	\N	2026-01-29 10:48:00-08	\N	\N	2026-01-29 10:48:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
55	friend_request_accepted	Frankie Cloudberry (Member) accepted your friend request	/member/149	\N	2026-01-30 06:00:00-08	2026-01-30 06:00:00-08	130	\N	\N	\N	\N	2026-01-30 06:00:00-08	\N	\N	2026-01-30 06:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
56	friend_request_accepted	Margo Dumpling (Member) accepted your friend request	/member/127	\N	2026-01-31 01:12:00-08	2026-01-31 01:12:00-08	149	\N	\N	\N	\N	2026-01-31 01:12:00-08	\N	\N	2026-01-31 01:12:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
57	friend_request_accepted	Ana Ortiz (Admin) accepted your friend request	/member/100	\N	2026-01-31 20:24:00-08	2026-01-31 20:24:00-08	141	\N	\N	\N	\N	2026-01-31 20:24:00-08	\N	\N	2026-01-31 20:24:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
58	friend_request_accepted	Rocco Puddlefoot (Member) accepted your friend request	/member/116	\N	2026-02-01 15:36:00-08	2026-02-01 15:36:00-08	126	\N	\N	\N	\N	2026-02-01 15:36:00-08	\N	\N	2026-02-01 15:36:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
59	friend_request_accepted	Percy Wobblestone (Member) accepted your friend request	/member/128	\N	2026-02-02 10:48:00-08	2026-02-02 10:48:00-08	136	\N	\N	\N	\N	2026-02-02 10:48:00-08	\N	\N	2026-02-02 10:48:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
60	friend_request_accepted	Frankie Cloudberry (Member) accepted your friend request	/member/149	\N	2026-02-03 06:00:00-08	2026-02-03 06:00:00-08	138	\N	\N	\N	\N	2026-02-03 06:00:00-08	\N	\N	2026-02-03 06:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
61	friend_request_accepted	Prue Weatherby (Member) accepted your friend request	/member/141	\N	2026-02-04 01:12:00-08	2026-02-04 01:12:00-08	128	\N	\N	\N	\N	2026-02-04 01:12:00-08	\N	\N	2026-02-04 01:12:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
62	friend_request_accepted	Hector Mudlark (Member) accepted your friend request	/member/132	\N	2026-02-04 20:24:00-08	2026-02-04 20:24:00-08	121	\N	\N	\N	\N	2026-02-04 20:24:00-08	\N	\N	2026-02-04 20:24:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
63	friend_request_accepted	Milo Featherby (Member) accepted your friend request	/member/112	\N	2026-02-05 15:36:00-08	2026-02-05 15:36:00-08	115	\N	\N	\N	\N	2026-02-05 15:36:00-08	\N	\N	2026-02-05 15:36:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
64	friend_request_accepted	Barnaby Quill (Admin) accepted your friend request	/member/101	\N	2026-02-06 10:48:00-08	2026-02-06 10:48:00-08	100	\N	\N	\N	\N	2026-02-06 10:48:00-08	\N	\N	2026-02-06 10:48:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
65	friend_request_accepted	Ana Ortiz (Admin) accepted your friend request	/member/100	\N	2026-02-07 06:00:00-08	2026-02-07 06:00:00-08	132	\N	\N	\N	\N	2026-02-07 06:00:00-08	\N	\N	2026-02-07 06:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
66	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	100	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
67	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	101	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
68	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	102	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
69	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	103	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
70	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	104	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
71	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	105	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
72	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	106	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
73	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	107	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
74	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	108	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
75	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	109	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
76	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	110	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
77	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	111	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
78	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	112	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
79	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	113	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
80	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	114	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
81	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	115	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
82	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	116	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
83	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	117	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
84	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	118	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
85	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	119	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
86	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	120	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
87	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	121	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
88	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	122	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
89	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	123	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
90	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	124	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
91	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	125	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
92	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	126	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
93	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	127	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
94	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	128	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
95	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	129	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
96	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	130	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
97	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	131	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
98	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	132	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
99	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	133	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
100	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	134	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
101	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	135	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
102	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	136	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
103	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	137	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
104	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	138	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
105	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	139	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
106	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	140	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
107	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	141	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
108	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	142	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
109	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	143	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
110	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	144	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
111	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	145	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
112	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	146	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
113	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	147	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
114	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	148	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
115	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	149	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	2026-01-16 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
116	action_update	Members filled 64 bags of litter	/actions/100	/actions/100	2026-01-16 04:00:00-08	2026-01-16 04:00:00-08	150	100	\N	\N	\N	2026-01-16 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
117	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	100	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
118	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	101	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
119	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	102	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
120	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	103	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
121	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	104	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
122	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	105	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
123	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	106	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
124	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	107	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
125	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	108	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
126	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	109	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
127	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	110	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
128	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	111	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
129	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	112	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
130	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	113	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
131	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	114	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
132	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	115	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
133	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	116	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
134	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	117	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
135	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	118	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
136	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	119	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
137	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	120	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
138	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	121	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
139	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	122	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
140	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	123	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
141	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	124	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
142	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	125	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
143	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	126	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
144	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	127	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
145	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	128	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
146	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	129	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
147	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	130	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
148	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	131	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
149	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	132	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
150	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	133	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
151	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	134	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
152	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	135	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
153	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	136	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
154	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	137	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
155	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	138	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
156	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	139	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
157	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	140	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
158	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	141	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
159	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	142	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
160	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	143	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
161	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	144	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
162	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	145	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
163	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	146	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
164	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	147	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
165	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	148	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
166	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	149	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	2026-01-23 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
167	action_update	Members signed up for 18 new library cards	/actions/101	/actions/101	2026-01-23 04:00:00-08	2026-01-23 04:00:00-08	150	101	\N	\N	\N	2026-01-23 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
168	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	100	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
169	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	101	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
170	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	102	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
171	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	103	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
172	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	104	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
173	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	105	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
174	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	106	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
175	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	107	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
176	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	108	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
177	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	109	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
178	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	110	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
179	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	111	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
180	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	112	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
181	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	113	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
182	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	114	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
183	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	115	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
184	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	116	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
185	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	117	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
186	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	118	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
187	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	119	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
188	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	120	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
189	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	121	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
190	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	122	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
191	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	123	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
192	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	124	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
193	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	125	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
194	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	126	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
195	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	127	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
196	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	128	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
197	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	129	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
198	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	130	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
199	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	131	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
200	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	132	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
201	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	133	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
202	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	134	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
203	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	135	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
204	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	136	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
205	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	137	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
206	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	138	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
207	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	139	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
208	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	140	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
209	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	141	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
210	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	142	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
211	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	143	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
212	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	144	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
213	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	145	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
214	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	146	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
215	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	147	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
216	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	148	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
217	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	149	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	2026-01-30 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
218	action_update	One in three fridges was set colder than needed	/actions/103	/actions/103	2026-01-30 04:00:00-08	2026-01-30 04:00:00-08	150	103	\N	\N	\N	2026-01-30 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
219	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	100	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
220	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	101	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
221	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	102	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
222	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	103	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
223	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	104	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
224	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	105	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
225	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	106	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
226	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	107	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
227	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	108	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
228	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	109	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
229	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	110	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
230	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	111	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
231	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	112	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
232	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	113	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
233	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	114	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
234	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	115	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
235	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	116	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
236	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	117	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
237	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	118	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
238	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	119	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
239	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	120	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
240	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	121	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
241	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	122	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
242	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	123	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
243	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	124	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
244	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	125	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
245	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	126	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
246	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	127	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
247	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	128	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
248	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	129	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
249	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	130	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
250	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	131	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
251	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	132	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
252	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	133	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
253	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	134	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
254	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	135	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
255	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	136	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
256	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	137	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
257	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	138	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
258	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	139	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
259	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	140	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
260	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	141	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
261	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	142	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
262	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	143	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
263	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	144	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
264	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	145	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
265	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	146	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
266	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	147	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
267	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	148	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
268	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	149	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	2026-02-06 04:00:00-08	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
269	action_update	Most members' utilities offer a rain barrel rebate	/actions/104	/actions/104	2026-02-06 04:00:00-08	2026-02-06 04:00:00-08	150	104	\N	\N	\N	2026-02-06 04:00:00-08	\N	\N	\N	t	\N	\N	\N	low	\N	\N	legacy	\N	\N	t	\N
\.


--
-- Data for Name: reminder_group; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.reminder_group (id, name, "emailMessage", "emailSubject", "textMessage", "memberActionEventId", "cohortType", "timingMode", send_range_start, send_range_end, "sendAtAbsolute", "sendAtSecondsFromDeadline", "allSent", "actionSuiteId", "deadlineEventId", relative_range_start_seconds_from_deadline, relative_range_end_seconds_from_deadline, "useSuiteTaskCount", "pushMessage", "userTagId", "excludeOptionalActions", "excludePreviouslyNotified", "timingAnchorEventId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: action_event_notif; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_event_notif (id, sent, "mailId", "userId", "mmsId", type, idempotency_key, "reminderGroupId", "createdAt", "notifiedActionIds", "memberActionEventId", "missNumber", "missedSuiteCopy", "actionSuiteId", "notificationId", "deletedAt", "socialProofOutcome", "socialProofUserIds", "socialProofActionIds", "deliveryPending") FROM stdin;
\.


--
-- Data for Name: action_form_variant; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_form_variant (id, "actionId", "formId", name, "splitValue", "createdAt", "updatedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: action_form_assignment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_form_assignment (id, "actionId", "userId", "variantId", "assignedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: action_manual_cohort_users_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_manual_cohort_users_user ("actionId", "userId") FROM stdin;
\.


--
-- Data for Name: group; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."group" (id, name, description, "publicDisplayName", "createdAt", "updatedAt") FROM stdin;
1	Staff	alliance strategic office staff	\N	2025-09-25 23:20:47.732697-07	2025-09-25 23:20:47.732697-07
2	Action testing	testing	\N	2025-10-08 19:33:31.817534-07	2025-10-09 20:51:24.373276-07
3	All Members	Every member	\N	2025-10-22 11:52:00.087999-07	2025-10-22 11:52:00.087999-07
\.


--
-- Data for Name: action_participating_groups_group; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_participating_groups_group ("actionId", "groupId") FROM stdin;
\.


--
-- Data for Name: action_partnership_response; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_partnership_response (id, "organizationName", "personName", contact, "outreachChannels", "audienceSize", "desiredCollaboration", notes, "createdAt", "updatedAt", "outreachOtherDetails", "organizationWebsite", "deletedAt") FROM stdin;
\.


--
-- Data for Name: action_partnership_note; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_partnership_note (id, "noteDate", body, "createdAt", "updatedAt", "responseId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: action_reminder; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_reminder (id, "emailMessage", "textMessage", "sendAtAbsolute", "sentAt", "memberActionEventId", "createdAt", "emailSubject", "cohortType", "timingMode", "sendAtSecondsFromDeadline") FROM stdin;
\.


--
-- Data for Name: action_reminder_users_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_reminder_users_user ("actionReminderId", "userId") FROM stdin;
\.


--
-- Data for Name: action_reviewer; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_reviewer (id, "actionId", name, url, icon, "position", "deletedAt") FROM stdin;
\.


--
-- Data for Name: action_stats_record; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_stats_record (id, "actionId", "actionName", "usersCompleted", "usersJoined", "completionRate", "lastCalculatedAt", "actionCompletedAt", "showInChart", "memberActionStartDate", "memberActionEndDate", "usersWithdrawn", "usersDismissed", "deletedAt", computation) FROM stdin;
\.


--
-- Data for Name: unread_content; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.unread_content (id, "contentType", "contentId", "groupingKey", "createdAt", "shouldPush", "pushDispatchedAt", "pushClaimedBy", "pushClaimedAt", "userId", "sendTime", "readAt", format, content, "deletedAt", visible) FROM stdin;
\.


--
-- Data for Name: action_update_exposure; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_update_exposure (id, "actionUpdateId", "userId", completed, copy, cid, "preparedAt", "unreadContentId", "deliveryClaimedAt", "deliveredAt", "hiddenAt", "emailFailedAt", "textFailedAt", "createdAt", "mailId", "mmsId", "deletedAt", "emailStartedAt", "textStartedAt") FROM stdin;
\.


--
-- Data for Name: action_update_snapshot_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.action_update_snapshot_history ("actionUpdateId", "schemaSnapshotId") FROM stdin;
100	2000
101	2001
103	2003
104	2004
\.


--
-- Data for Name: ai_detection_result; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ai_detection_result (id, "entityType", "entityId", "fieldPath", status, "aiProbability", "rawApiResponse", "modelVersion", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: ambassador_invite_goal; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ambassador_invite_goal (id, "targetSuccessfulRecruits", "startAt", "dueAt", "createdAt", "updatedAt", "ambassadorId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: ambassador_program_member; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ambassador_program_member (id, invited, "activeParticipant", "createdAt", "updatedAt", "userId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: ambassador_program_interaction; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ambassador_program_interaction (id, text, "interactionDate", "createdAt", "programMemberId", "createdById", "deletedAt") FROM stdin;
\.


--
-- Data for Name: comment_likes_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.comment_likes_user ("commentId", "userId") FROM stdin;
1000	103
1000	114
1000	125
1000	136
1000	147
1001	110
1001	121
1001	132
1001	143
1002	106
1002	117
1002	128
1002	139
1002	150
1003	102
1003	113
1003	124
1003	135
1003	146
1004	109
1004	120
1004	131
1004	142
1005	105
1005	116
1005	127
1005	138
1005	149
1006	101
1006	112
1006	123
1006	134
1006	145
1007	108
1007	119
1007	130
1007	141
1008	104
1008	115
1008	126
1008	137
1008	148
1009	100
1009	111
1009	122
1009	133
1009	144
1010	107
1010	118
1010	129
1011	103
1011	114
1011	125
1011	136
1011	147
1012	110
1012	121
1012	132
1012	143
1013	106
1013	117
1013	128
1013	139
1013	150
1014	102
1014	113
1014	124
1014	135
1014	146
1015	109
1015	120
1015	131
1015	142
1016	105
1016	116
1016	127
1016	138
1016	149
1017	101
1017	112
1017	123
1017	134
1017	145
1018	108
1018	119
1018	130
1018	141
\.


--
-- Data for Name: communique; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.communique (id, title, "bodyText", "headerImage", "dateCreated", "dateUpdated") FROM stdin;
\.


--
-- Data for Name: communique_users_read; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.communique_users_read ("communiqueId", "userId") FROM stdin;
\.


--
-- Data for Name: community_leaders_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.community_leaders_user ("communityId", "userId") FROM stdin;
1	103
2	104
3	105
4	106
5	107
\.


--
-- Data for Name: community_users_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.community_users_user ("communityId", "userId") FROM stdin;
1	103
1	110
1	115
1	120
1	125
1	130
1	135
1	140
1	145
1	150
2	104
2	111
2	116
2	121
2	126
2	131
2	136
2	141
2	146
3	105
3	112
3	117
3	122
3	127
3	132
3	137
3	142
3	147
4	106
4	108
4	113
4	118
4	123
4	128
4	133
4	138
4	143
4	148
5	107
5	109
5	114
5	119
5	124
5	129
5	134
5	139
5	144
5	149
\.


--
-- Data for Name: conversation; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.conversation (id, "createdAt", "updatedAt", type, title, photo, "communityId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: custom_link; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.custom_link (id, label, slug, destination, visits, "createdAt", "updatedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: custom_validator; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.custom_validator (id, type, "idArgument", expression, "deletedAt") FROM stdin;
1	SignedContract	\N	\N	\N
2	AddedProfileDescription	\N	\N	\N
3	UploadedPhoto	\N	\N	\N
4	RepliedToForumPost	\N	\N	\N
5	RepliedToForumPost	\N	\N	\N
6	RepliedToForumPost	\N	\N	\N
7	RepliedToForumPost	\N	\N	\N
8	RepliedToForumPost	\N	\N	\N
9	RepliedToForumPost	\N	\N	\N
10	RepliedToForumPost	\N	\N	\N
11	RepliedToForumPost	\N	\N	\N
12	RepliedToForumPost	\N	\N	\N
13	RepliedToForumPost	\N	\N	\N
14	RepliedToForumPost	\N	\N	\N
15	RepliedToForumPost	\N	\N	\N
16	AddedProfileDescription	\N	\N	\N
17	RepliedToForumPost	\N	\N	\N
18	HasPhoneNumber	\N	\N	\N
19	IsPhoneNumberValid	\N	\N	\N
20	MemberTag	\N	\N	\N
21	MemberCommunity	\N	\N	\N
22	AnyCommunity	\N	\N	\N
23	MemberTag	17b76614-3266-4aa4-87c8-2f29516253c1	\N	\N
24	MemberTag	17b76614-3266-4aa4-87c8-2f29516253c	\N	\N
25	MemberTag	17b76614-3266-4aa4-87c8-2f29516253c1 	\N	\N
26	MemberTag	17b76614-3266-4aa4-87c8-2f29516253c1  	\N	\N
27	MemberTag	17b76614-3266-4aa4-87c8-2f29516253c13	\N	\N
28	RepliedToForumPost	9	\N	\N
\.


--
-- Data for Name: daily_stats_record; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.daily_stats_record (id, "dayId", date, "signedMembers", "suspendedMembers", "actionsCompleted", "invitesCreated", "invitesAccepted", "anonFormSubmissions", "deletedAt") FROM stdin;
\.


--
-- Data for Name: event_log; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.event_log (id, event, message, blob, "createdAt", "userId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: experiment_assignment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.experiment_assignment (id, "userId", experiment, arm, "createdAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: external_share_target; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.external_share_target (id, name, url, "paramName", "createdAt", "updatedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: follow_up_form; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.follow_up_form (id, "startDate", "endDate", name, "actionId", "formId", instructions, "cohortExpression", "deletedAt") FROM stdin;
\.


--
-- Data for Name: form_response_draft; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.form_response_draft (id, "userId", "formId", "actionId", "formSnapshotId", answers, "publicAnswers", "currentPageIndex", "updatedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: form_row_assignment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.form_row_assignment (id, "formId", "userId", "rowKey", "assignedAt") FROM stdin;
\.


--
-- Data for Name: form_snapshot_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.form_snapshot_history ("formId", "formSnapshotId") FROM stdin;
68	44
6	41
65	43
5	1
3	29
1000	1000
1001	1001
1002	1002
1003	1003
1004	1004
1005	1005
1006	1006
1007	1007
1008	1008
\.


--
-- Data for Name: formula; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.formula (id, name, "createdAt", "updatedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: formula_version; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.formula_version (id, "formulaId", name, tree, notes, "savedById", "createdAt") FROM stdin;
\.


--
-- Data for Name: friend; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.friend (id, status, "createdAt", "acceptedAt", "updatedAt", "requesterId", "addresseeId", "sentNotifId", "acceptedNotifId", "deletedAt") FROM stdin;
100	pending	2026-01-02 06:00:00-08	\N	2026-01-02 06:00:00-08	100	103	\N	\N	\N
101	pending	2026-01-03 01:12:00-08	\N	2026-01-03 01:12:00-08	149	135	\N	\N	\N
102	pending	2026-01-03 20:24:00-08	\N	2026-01-03 20:24:00-08	126	120	\N	\N	\N
103	pending	2026-01-04 15:36:00-08	\N	2026-01-04 15:36:00-08	123	112	\N	\N	\N
104	pending	2026-01-05 10:48:00-08	\N	2026-01-05 10:48:00-08	128	137	\N	\N	\N
105	pending	2026-01-06 06:00:00-08	\N	2026-01-06 06:00:00-08	113	107	\N	\N	\N
106	accepted	2026-01-07 01:12:00-08	2026-01-07 09:12:00	2026-01-07 01:12:00-08	138	126	\N	\N	\N
107	accepted	2026-01-07 20:24:00-08	2026-01-08 04:24:00	2026-01-07 20:24:00-08	110	118	\N	\N	\N
108	accepted	2026-01-08 15:36:00-08	2026-01-08 23:36:00	2026-01-08 15:36:00-08	114	127	\N	\N	\N
109	accepted	2026-01-09 10:48:00-08	2026-01-09 18:48:00	2026-01-09 10:48:00-08	115	149	\N	\N	\N
110	accepted	2026-01-10 06:00:00-08	2026-01-10 14:00:00	2026-01-10 06:00:00-08	112	144	\N	\N	\N
111	accepted	2026-01-11 01:12:00-08	2026-01-11 09:12:00	2026-01-11 01:12:00-08	109	107	\N	\N	\N
112	accepted	2026-01-11 20:24:00-08	2026-01-12 04:24:00	2026-01-11 20:24:00-08	107	114	\N	\N	\N
113	accepted	2026-01-12 15:36:00-08	2026-01-12 23:36:00	2026-01-12 15:36:00-08	127	138	\N	\N	\N
114	accepted	2026-01-13 10:48:00-08	2026-01-13 18:48:00	2026-01-13 10:48:00-08	103	146	\N	\N	\N
115	accepted	2026-01-14 06:00:00-08	2026-01-14 14:00:00	2026-01-14 06:00:00-08	128	131	\N	\N	\N
116	accepted	2026-01-15 01:12:00-08	2026-01-15 09:12:00	2026-01-15 01:12:00-08	134	149	\N	\N	\N
117	accepted	2026-01-15 20:24:00-08	2026-01-16 04:24:00	2026-01-15 20:24:00-08	131	146	\N	\N	\N
118	accepted	2026-01-16 15:36:00-08	2026-01-16 23:36:00	2026-01-16 15:36:00-08	142	102	\N	\N	\N
119	accepted	2026-01-17 10:48:00-08	2026-01-17 18:48:00	2026-01-17 10:48:00-08	108	118	\N	\N	\N
120	accepted	2026-01-18 06:00:00-08	2026-01-18 14:00:00	2026-01-18 06:00:00-08	121	101	\N	\N	\N
121	accepted	2026-01-19 01:12:00-08	2026-01-19 09:12:00	2026-01-19 01:12:00-08	104	139	\N	\N	\N
122	accepted	2026-01-19 20:24:00-08	2026-01-20 04:24:00	2026-01-19 20:24:00-08	118	121	\N	\N	\N
123	accepted	2026-01-20 15:36:00-08	2026-01-20 23:36:00	2026-01-20 15:36:00-08	123	148	\N	\N	\N
124	accepted	2026-01-21 10:48:00-08	2026-01-21 18:48:00	2026-01-21 10:48:00-08	116	118	\N	\N	\N
125	accepted	2026-01-22 06:00:00-08	2026-01-22 14:00:00	2026-01-22 06:00:00-08	107	106	\N	\N	\N
126	accepted	2026-01-23 01:12:00-08	2026-01-23 09:12:00	2026-01-23 01:12:00-08	146	116	\N	\N	\N
127	accepted	2026-01-23 20:24:00-08	2026-01-24 04:24:00	2026-01-23 20:24:00-08	109	132	\N	\N	\N
128	accepted	2026-01-24 15:36:00-08	2026-01-24 23:36:00	2026-01-24 15:36:00-08	117	102	\N	\N	\N
129	accepted	2026-01-25 10:48:00-08	2026-01-25 18:48:00	2026-01-25 10:48:00-08	134	146	\N	\N	\N
130	accepted	2026-01-26 06:00:00-08	2026-01-26 14:00:00	2026-01-26 06:00:00-08	127	142	\N	\N	\N
131	accepted	2026-01-27 01:12:00-08	2026-01-27 09:12:00	2026-01-27 01:12:00-08	133	146	\N	\N	\N
132	accepted	2026-01-27 20:24:00-08	2026-01-28 04:24:00	2026-01-27 20:24:00-08	105	127	\N	\N	\N
133	accepted	2026-01-28 15:36:00-08	2026-01-28 23:36:00	2026-01-28 15:36:00-08	133	145	\N	\N	\N
134	accepted	2026-01-29 10:48:00-08	2026-01-29 18:48:00	2026-01-29 10:48:00-08	148	142	\N	\N	\N
135	accepted	2026-01-30 06:00:00-08	2026-01-30 14:00:00	2026-01-30 06:00:00-08	130	149	\N	\N	\N
136	accepted	2026-01-31 01:12:00-08	2026-01-31 09:12:00	2026-01-31 01:12:00-08	149	127	\N	\N	\N
137	accepted	2026-01-31 20:24:00-08	2026-02-01 04:24:00	2026-01-31 20:24:00-08	141	100	\N	\N	\N
138	accepted	2026-02-01 15:36:00-08	2026-02-01 23:36:00	2026-02-01 15:36:00-08	126	116	\N	\N	\N
139	accepted	2026-02-02 10:48:00-08	2026-02-02 18:48:00	2026-02-02 10:48:00-08	136	128	\N	\N	\N
140	accepted	2026-02-03 06:00:00-08	2026-02-03 14:00:00	2026-02-03 06:00:00-08	138	149	\N	\N	\N
141	accepted	2026-02-04 01:12:00-08	2026-02-04 09:12:00	2026-02-04 01:12:00-08	128	141	\N	\N	\N
142	accepted	2026-02-04 20:24:00-08	2026-02-05 04:24:00	2026-02-04 20:24:00-08	121	132	\N	\N	\N
143	accepted	2026-02-05 15:36:00-08	2026-02-05 23:36:00	2026-02-05 15:36:00-08	115	112	\N	\N	\N
144	accepted	2026-02-06 10:48:00-08	2026-02-06 18:48:00	2026-02-06 10:48:00-08	100	101	\N	\N	\N
145	accepted	2026-02-07 06:00:00-08	2026-02-07 14:00:00	2026-02-07 06:00:00-08	132	100	\N	\N	\N
\.


--
-- Data for Name: general_update; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.general_update (id, name, "createdAt", "updatedAt", "startDate", "endDate", "useManualCohort", "manualCohortUserIds", priority, "schemaSnapshotId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: general_update_activity; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.general_update_activity (id, type, "generalUpdateId", "userId", "createdAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: general_update_snapshot_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.general_update_snapshot_history ("generalUpdateId", "schemaSnapshotId") FROM stdin;
\.


--
-- Data for Name: general_update_suites_action_suite; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.general_update_suites_action_suite ("generalUpdateId", "actionSuiteId") FROM stdin;
\.


--
-- Data for Name: general_update_tags_tag; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.general_update_tags_tag ("generalUpdateId", "tagId") FROM stdin;
\.


--
-- Data for Name: group_participating_in_action; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.group_participating_in_action ("groupId", "actionId") FROM stdin;
\.


--
-- Data for Name: group_users_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.group_users_user ("groupId", "userId") FROM stdin;
1	100
1	101
1	102
2	100
2	101
2	102
2	103
2	104
2	105
2	106
2	107
3	100
3	101
3	102
3	103
3	104
3	105
3	106
3	107
3	108
3	109
3	110
3	111
3	112
3	113
3	114
3	115
3	116
3	117
3	118
3	119
3	120
3	121
3	122
3	123
3	124
3	125
3	126
3	127
3	128
3	129
3	130
3	131
3	132
3	133
3	134
3	135
3	136
3	137
3	138
3	139
3	140
3	141
3	142
3	143
3	144
3	145
3	146
3	147
3	148
3	149
3	150
\.


--
-- Data for Name: hosted_doc; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.hosted_doc (id, slug, notes, "s3Key", views, "uploadedById", "fileReplacedById", "fileReplacedAt", "createdAt", "updatedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: invite_message_template; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.invite_message_template (id, template, "deletedAt") FROM stdin;
\.


--
-- Data for Name: kora_abandoned_signup; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.kora_abandoned_signup (id, channel, destination, provider, "verifiedAt") FROM stdin;
\.


--
-- Data for Name: kora_batch; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.kora_batch (id, "transcriptsPerAssignment", "reviewsPerTranscript", "createdAt", "retiredAt", "closesAt") FROM stdin;
\.


--
-- Data for Name: kora_participant; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.kora_participant (id, name, email, "phoneNumber", "timeZone", "contactVerifiedAt", "createdAt", "launchNotifiedAt") FROM stdin;
\.


--
-- Data for Name: kora_reviewer; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.kora_reviewer (id, "participantId", "userId", "profileAnsweredAt", "createdAt", "deletedAt", "moreNotifiedAt", "optOutCategories") FROM stdin;
\.


--
-- Data for Name: kora_assignment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.kora_assignment (id, "reviewerId", extra, "schemaBatchId", export, "lastActivityAt", "completedAt", "createdAt", "deletedAt", "closesAt", "actionId", "activeSeconds", "activeReportedAt") FROM stdin;
\.


--
-- Data for Name: kora_transcript; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.kora_transcript (id, "batchId", "position", category, content, "contentHash", "estimatedSeconds", "wordCount") FROM stdin;
\.


--
-- Data for Name: kora_assignment_transcript; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.kora_assignment_transcript ("assignmentId", "transcriptId", "position", status, "lastActivityAt") FROM stdin;
\.


--
-- Data for Name: kora_batch_event; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.kora_batch_event (id, kind, "batchId", "batchUploadedAt", "transcriptCount", "ratingCount", "assignmentCount", "assignmentId", "reviewerId", "adminId", "adminName", "createdAt") FROM stdin;
\.


--
-- Data for Name: kora_participant_oauth_identity; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.kora_participant_oauth_identity (id, "participantId", provider, subject, email, "createdAt") FROM stdin;
\.


--
-- Data for Name: kora_participant_session; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.kora_participant_session ("tokenHash", "participantId", "expiresAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: kora_participant_signup; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.kora_participant_signup ("tokenHash", channel, destination, "expiresAt", "createdAt", provider, subject) FROM stdin;
\.


--
-- Data for Name: lease; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.lease (key, owner, "fencingToken", "expiresAt") FROM stdin;
\.


--
-- Data for Name: message_tracking; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.message_tracking (id, "trackingId", channel, source, "userId", "waitlistEntryId", "actionEventNotifId", context, "createdAt", legacy, "deletedAt") FROM stdin;
\.


--
-- Data for Name: link_opening; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.link_opening (id, "openingId", "messageTrackingId", destination, platform, "observedAt", "receivedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: member_list; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.member_list (id, name, "createdAt", "updatedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: member_list_version; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.member_list_version (id, "listId", "savedById", "createdAt") FROM stdin;
\.


--
-- Data for Name: member_list_member; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.member_list_member ("versionId", "userId") FROM stdin;
\.


--
-- Data for Name: message; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.message (id, body, "createdAt", "updatedAt", "authorId", "conversationId", "replyToId", "deletedAt", attachments) FROM stdin;
\.


--
-- Data for Name: mms_media; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mms_media (id, "mmsId", "contentType", "twilioUrl", "twilioDeletedAt", "twilioDeleteAttempts", "lastTwilioDeleteAttemptAt", "s3Key", "copyAttempts", "lastCopyAttemptAt", "createdAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: mms_optout; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mms_optout (id, "phoneNumber", reason, "createdAt", "updatedAt", "rawBody", "userId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: mms_thread; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mms_thread (id, "phoneNumber", "optedOut", "createdAt", "updatedAt", "launchCutoffId") FROM stdin;
\.


--
-- Data for Name: mms_thread_event; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.mms_thread_event (id, kind, "afterMmsId", "markedById", "createdAt") FROM stdin;
\.


--
-- Data for Name: notification_associated_users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notification_associated_users ("notificationId", "userId") FROM stdin;
\.


--
-- Data for Name: notification_preference; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notification_preference ("userId", kind, channel, enabled, source) FROM stdin;
100	action_updates	push	t	migrated
101	action_updates	push	t	migrated
102	action_updates	push	t	migrated
103	action_updates	push	t	migrated
104	action_updates	push	t	migrated
105	action_updates	push	t	migrated
106	action_updates	push	t	migrated
107	action_updates	push	t	migrated
108	action_updates	push	t	migrated
109	action_updates	push	t	migrated
110	action_updates	push	t	migrated
111	action_updates	push	t	migrated
112	action_updates	push	t	migrated
113	action_updates	push	t	migrated
114	action_updates	push	t	migrated
115	action_updates	push	t	migrated
116	action_updates	push	t	migrated
117	action_updates	push	t	migrated
118	action_updates	push	t	migrated
119	action_updates	push	t	migrated
120	action_updates	push	t	migrated
121	action_updates	push	t	migrated
122	action_updates	push	t	migrated
123	action_updates	push	t	migrated
124	action_updates	push	t	migrated
125	action_updates	push	t	migrated
126	action_updates	push	t	migrated
127	action_updates	push	t	migrated
128	action_updates	push	t	migrated
129	action_updates	push	t	migrated
130	action_updates	push	t	migrated
131	action_updates	push	t	migrated
132	action_updates	push	t	migrated
133	action_updates	push	t	migrated
134	action_updates	push	t	migrated
135	action_updates	push	t	migrated
136	action_updates	push	t	migrated
137	action_updates	push	t	migrated
138	action_updates	push	t	migrated
139	action_updates	push	t	migrated
140	action_updates	push	t	migrated
141	action_updates	push	t	migrated
142	action_updates	push	t	migrated
143	action_updates	push	t	migrated
144	action_updates	push	t	migrated
145	action_updates	push	t	migrated
146	action_updates	push	t	migrated
147	action_updates	push	t	migrated
148	action_updates	push	t	migrated
149	action_updates	push	t	migrated
150	action_updates	push	t	migrated
100	comments_and_replies	push	t	migrated
101	comments_and_replies	push	t	migrated
102	comments_and_replies	push	t	migrated
103	comments_and_replies	push	t	migrated
104	comments_and_replies	push	t	migrated
105	comments_and_replies	push	t	migrated
106	comments_and_replies	push	t	migrated
107	comments_and_replies	push	t	migrated
108	comments_and_replies	push	t	migrated
109	comments_and_replies	push	t	migrated
110	comments_and_replies	push	t	migrated
111	comments_and_replies	push	t	migrated
112	comments_and_replies	push	t	migrated
113	comments_and_replies	push	t	migrated
114	comments_and_replies	push	t	migrated
115	comments_and_replies	push	t	migrated
116	comments_and_replies	push	t	migrated
117	comments_and_replies	push	t	migrated
118	comments_and_replies	push	t	migrated
119	comments_and_replies	push	t	migrated
120	comments_and_replies	push	t	migrated
121	comments_and_replies	push	t	migrated
122	comments_and_replies	push	t	migrated
123	comments_and_replies	push	t	migrated
124	comments_and_replies	push	t	migrated
125	comments_and_replies	push	t	migrated
126	comments_and_replies	push	t	migrated
127	comments_and_replies	push	t	migrated
128	comments_and_replies	push	t	migrated
129	comments_and_replies	push	t	migrated
130	comments_and_replies	push	t	migrated
131	comments_and_replies	push	t	migrated
132	comments_and_replies	push	t	migrated
133	comments_and_replies	push	t	migrated
134	comments_and_replies	push	t	migrated
135	comments_and_replies	push	t	migrated
136	comments_and_replies	push	t	migrated
137	comments_and_replies	push	t	migrated
138	comments_and_replies	push	t	migrated
139	comments_and_replies	push	t	migrated
140	comments_and_replies	push	t	migrated
141	comments_and_replies	push	t	migrated
142	comments_and_replies	push	t	migrated
143	comments_and_replies	push	t	migrated
144	comments_and_replies	push	t	migrated
145	comments_and_replies	push	t	migrated
146	comments_and_replies	push	t	migrated
147	comments_and_replies	push	t	migrated
148	comments_and_replies	push	t	migrated
149	comments_and_replies	push	t	migrated
150	comments_and_replies	push	t	migrated
100	messages	push	t	migrated
101	messages	push	t	migrated
102	messages	push	t	migrated
103	messages	push	t	migrated
104	messages	push	t	migrated
105	messages	push	t	migrated
106	messages	push	t	migrated
107	messages	push	t	migrated
108	messages	push	t	migrated
109	messages	push	t	migrated
110	messages	push	t	migrated
111	messages	push	t	migrated
112	messages	push	t	migrated
113	messages	push	t	migrated
114	messages	push	t	migrated
115	messages	push	t	migrated
116	messages	push	t	migrated
117	messages	push	t	migrated
118	messages	push	t	migrated
119	messages	push	t	migrated
120	messages	push	t	migrated
121	messages	push	t	migrated
122	messages	push	t	migrated
123	messages	push	t	migrated
124	messages	push	t	migrated
125	messages	push	t	migrated
126	messages	push	t	migrated
127	messages	push	t	migrated
128	messages	push	t	migrated
129	messages	push	t	migrated
130	messages	push	t	migrated
131	messages	push	t	migrated
132	messages	push	t	migrated
133	messages	push	t	migrated
134	messages	push	t	migrated
135	messages	push	t	migrated
136	messages	push	t	migrated
137	messages	push	t	migrated
138	messages	push	t	migrated
139	messages	push	t	migrated
140	messages	push	t	migrated
141	messages	push	t	migrated
142	messages	push	t	migrated
143	messages	push	t	migrated
144	messages	push	t	migrated
145	messages	push	t	migrated
146	messages	push	t	migrated
147	messages	push	t	migrated
148	messages	push	t	migrated
149	messages	push	t	migrated
150	messages	push	t	migrated
100	friend_requests	push	t	migrated
101	friend_requests	push	t	migrated
102	friend_requests	push	t	migrated
103	friend_requests	push	t	migrated
104	friend_requests	push	t	migrated
105	friend_requests	push	t	migrated
106	friend_requests	push	t	migrated
107	friend_requests	push	t	migrated
108	friend_requests	push	t	migrated
109	friend_requests	push	t	migrated
110	friend_requests	push	t	migrated
111	friend_requests	push	t	migrated
112	friend_requests	push	t	migrated
113	friend_requests	push	t	migrated
114	friend_requests	push	t	migrated
115	friend_requests	push	t	migrated
116	friend_requests	push	t	migrated
117	friend_requests	push	t	migrated
118	friend_requests	push	t	migrated
119	friend_requests	push	t	migrated
120	friend_requests	push	t	migrated
121	friend_requests	push	t	migrated
122	friend_requests	push	t	migrated
123	friend_requests	push	t	migrated
124	friend_requests	push	t	migrated
125	friend_requests	push	t	migrated
126	friend_requests	push	t	migrated
127	friend_requests	push	t	migrated
128	friend_requests	push	t	migrated
129	friend_requests	push	t	migrated
130	friend_requests	push	t	migrated
131	friend_requests	push	t	migrated
132	friend_requests	push	t	migrated
133	friend_requests	push	t	migrated
134	friend_requests	push	t	migrated
135	friend_requests	push	t	migrated
136	friend_requests	push	t	migrated
137	friend_requests	push	t	migrated
138	friend_requests	push	t	migrated
139	friend_requests	push	t	migrated
140	friend_requests	push	t	migrated
141	friend_requests	push	t	migrated
142	friend_requests	push	t	migrated
143	friend_requests	push	t	migrated
144	friend_requests	push	t	migrated
145	friend_requests	push	t	migrated
146	friend_requests	push	t	migrated
147	friend_requests	push	t	migrated
148	friend_requests	push	t	migrated
149	friend_requests	push	t	migrated
150	friend_requests	push	t	migrated
100	friend_request_accepted	push	t	migrated
101	friend_request_accepted	push	t	migrated
102	friend_request_accepted	push	t	migrated
103	friend_request_accepted	push	t	migrated
104	friend_request_accepted	push	t	migrated
105	friend_request_accepted	push	t	migrated
106	friend_request_accepted	push	t	migrated
107	friend_request_accepted	push	t	migrated
108	friend_request_accepted	push	t	migrated
109	friend_request_accepted	push	t	migrated
110	friend_request_accepted	push	t	migrated
111	friend_request_accepted	push	t	migrated
112	friend_request_accepted	push	t	migrated
113	friend_request_accepted	push	t	migrated
114	friend_request_accepted	push	t	migrated
115	friend_request_accepted	push	t	migrated
116	friend_request_accepted	push	t	migrated
117	friend_request_accepted	push	t	migrated
118	friend_request_accepted	push	t	migrated
119	friend_request_accepted	push	t	migrated
120	friend_request_accepted	push	t	migrated
121	friend_request_accepted	push	t	migrated
122	friend_request_accepted	push	t	migrated
123	friend_request_accepted	push	t	migrated
124	friend_request_accepted	push	t	migrated
125	friend_request_accepted	push	t	migrated
126	friend_request_accepted	push	t	migrated
127	friend_request_accepted	push	t	migrated
128	friend_request_accepted	push	t	migrated
129	friend_request_accepted	push	t	migrated
130	friend_request_accepted	push	t	migrated
131	friend_request_accepted	push	t	migrated
132	friend_request_accepted	push	t	migrated
133	friend_request_accepted	push	t	migrated
134	friend_request_accepted	push	t	migrated
135	friend_request_accepted	push	t	migrated
136	friend_request_accepted	push	t	migrated
137	friend_request_accepted	push	t	migrated
138	friend_request_accepted	push	t	migrated
139	friend_request_accepted	push	t	migrated
140	friend_request_accepted	push	t	migrated
141	friend_request_accepted	push	t	migrated
142	friend_request_accepted	push	t	migrated
143	friend_request_accepted	push	t	migrated
144	friend_request_accepted	push	t	migrated
145	friend_request_accepted	push	t	migrated
146	friend_request_accepted	push	t	migrated
147	friend_request_accepted	push	t	migrated
148	friend_request_accepted	push	t	migrated
149	friend_request_accepted	push	t	migrated
150	friend_request_accepted	push	t	migrated
100	likes	push	t	migrated
101	likes	push	t	migrated
102	likes	push	t	migrated
103	likes	push	t	migrated
104	likes	push	t	migrated
105	likes	push	t	migrated
106	likes	push	t	migrated
107	likes	push	t	migrated
108	likes	push	t	migrated
109	likes	push	t	migrated
110	likes	push	t	migrated
111	likes	push	t	migrated
112	likes	push	t	migrated
113	likes	push	t	migrated
114	likes	push	t	migrated
115	likes	push	t	migrated
116	likes	push	t	migrated
117	likes	push	t	migrated
118	likes	push	t	migrated
119	likes	push	t	migrated
120	likes	push	t	migrated
121	likes	push	t	migrated
122	likes	push	t	migrated
123	likes	push	t	migrated
124	likes	push	t	migrated
125	likes	push	t	migrated
126	likes	push	t	migrated
127	likes	push	t	migrated
128	likes	push	t	migrated
129	likes	push	t	migrated
130	likes	push	t	migrated
131	likes	push	t	migrated
132	likes	push	t	migrated
133	likes	push	t	migrated
134	likes	push	t	migrated
135	likes	push	t	migrated
136	likes	push	t	migrated
137	likes	push	t	migrated
138	likes	push	t	migrated
139	likes	push	t	migrated
140	likes	push	t	migrated
141	likes	push	t	migrated
142	likes	push	t	migrated
143	likes	push	t	migrated
144	likes	push	t	migrated
145	likes	push	t	migrated
146	likes	push	t	migrated
147	likes	push	t	migrated
148	likes	push	t	migrated
149	likes	push	t	migrated
150	likes	push	t	migrated
100	group_member_joined	text	f	migrated
101	group_member_joined	text	f	migrated
102	group_member_joined	text	f	migrated
103	group_member_joined	text	f	migrated
104	group_member_joined	text	f	migrated
105	group_member_joined	text	f	migrated
106	group_member_joined	text	f	migrated
107	group_member_joined	text	f	migrated
108	group_member_joined	text	f	migrated
109	group_member_joined	text	f	migrated
110	group_member_joined	text	f	migrated
111	group_member_joined	text	f	migrated
112	group_member_joined	text	f	migrated
113	group_member_joined	text	f	migrated
114	group_member_joined	text	f	migrated
115	group_member_joined	text	f	migrated
116	group_member_joined	text	f	migrated
117	group_member_joined	text	f	migrated
118	group_member_joined	text	f	migrated
119	group_member_joined	text	f	migrated
120	group_member_joined	text	f	migrated
121	group_member_joined	text	f	migrated
122	group_member_joined	text	f	migrated
123	group_member_joined	text	f	migrated
124	group_member_joined	text	f	migrated
125	group_member_joined	text	f	migrated
126	group_member_joined	text	f	migrated
127	group_member_joined	text	f	migrated
128	group_member_joined	text	f	migrated
129	group_member_joined	text	f	migrated
130	group_member_joined	text	f	migrated
131	group_member_joined	text	f	migrated
132	group_member_joined	text	f	migrated
133	group_member_joined	text	f	migrated
134	group_member_joined	text	f	migrated
135	group_member_joined	text	f	migrated
136	group_member_joined	text	f	migrated
137	group_member_joined	text	f	migrated
138	group_member_joined	text	f	migrated
139	group_member_joined	text	f	migrated
140	group_member_joined	text	f	migrated
141	group_member_joined	text	f	migrated
142	group_member_joined	text	f	migrated
143	group_member_joined	text	f	migrated
144	group_member_joined	text	f	migrated
145	group_member_joined	text	f	migrated
146	group_member_joined	text	f	migrated
147	group_member_joined	text	f	migrated
148	group_member_joined	text	f	migrated
149	group_member_joined	text	f	migrated
150	group_member_joined	text	f	migrated
100	group_member_joined	push	t	migrated
101	group_member_joined	push	t	migrated
102	group_member_joined	push	t	migrated
103	group_member_joined	push	t	migrated
104	group_member_joined	push	t	migrated
105	group_member_joined	push	t	migrated
106	group_member_joined	push	t	migrated
107	group_member_joined	push	t	migrated
108	group_member_joined	push	t	migrated
109	group_member_joined	push	t	migrated
110	group_member_joined	push	t	migrated
111	group_member_joined	push	t	migrated
112	group_member_joined	push	t	migrated
113	group_member_joined	push	t	migrated
114	group_member_joined	push	t	migrated
115	group_member_joined	push	t	migrated
116	group_member_joined	push	t	migrated
117	group_member_joined	push	t	migrated
118	group_member_joined	push	t	migrated
119	group_member_joined	push	t	migrated
120	group_member_joined	push	t	migrated
121	group_member_joined	push	t	migrated
122	group_member_joined	push	t	migrated
123	group_member_joined	push	t	migrated
124	group_member_joined	push	t	migrated
125	group_member_joined	push	t	migrated
126	group_member_joined	push	t	migrated
127	group_member_joined	push	t	migrated
128	group_member_joined	push	t	migrated
129	group_member_joined	push	t	migrated
130	group_member_joined	push	t	migrated
131	group_member_joined	push	t	migrated
132	group_member_joined	push	t	migrated
133	group_member_joined	push	t	migrated
134	group_member_joined	push	t	migrated
135	group_member_joined	push	t	migrated
136	group_member_joined	push	t	migrated
137	group_member_joined	push	t	migrated
138	group_member_joined	push	t	migrated
139	group_member_joined	push	t	migrated
140	group_member_joined	push	t	migrated
141	group_member_joined	push	t	migrated
142	group_member_joined	push	t	migrated
143	group_member_joined	push	t	migrated
144	group_member_joined	push	t	migrated
145	group_member_joined	push	t	migrated
146	group_member_joined	push	t	migrated
147	group_member_joined	push	t	migrated
148	group_member_joined	push	t	migrated
149	group_member_joined	push	t	migrated
150	group_member_joined	push	t	migrated
100	member_joined_community	push	t	migrated
101	member_joined_community	push	t	migrated
102	member_joined_community	push	t	migrated
103	member_joined_community	push	t	migrated
104	member_joined_community	push	t	migrated
105	member_joined_community	push	t	migrated
106	member_joined_community	push	t	migrated
107	member_joined_community	push	t	migrated
108	member_joined_community	push	t	migrated
109	member_joined_community	push	t	migrated
110	member_joined_community	push	t	migrated
111	member_joined_community	push	t	migrated
112	member_joined_community	push	t	migrated
113	member_joined_community	push	t	migrated
114	member_joined_community	push	t	migrated
115	member_joined_community	push	t	migrated
116	member_joined_community	push	t	migrated
117	member_joined_community	push	t	migrated
118	member_joined_community	push	t	migrated
119	member_joined_community	push	t	migrated
120	member_joined_community	push	t	migrated
121	member_joined_community	push	t	migrated
122	member_joined_community	push	t	migrated
123	member_joined_community	push	t	migrated
124	member_joined_community	push	t	migrated
125	member_joined_community	push	t	migrated
126	member_joined_community	push	t	migrated
127	member_joined_community	push	t	migrated
128	member_joined_community	push	t	migrated
129	member_joined_community	push	t	migrated
130	member_joined_community	push	t	migrated
131	member_joined_community	push	t	migrated
132	member_joined_community	push	t	migrated
133	member_joined_community	push	t	migrated
134	member_joined_community	push	t	migrated
135	member_joined_community	push	t	migrated
136	member_joined_community	push	t	migrated
137	member_joined_community	push	t	migrated
138	member_joined_community	push	t	migrated
139	member_joined_community	push	t	migrated
140	member_joined_community	push	t	migrated
141	member_joined_community	push	t	migrated
142	member_joined_community	push	t	migrated
143	member_joined_community	push	t	migrated
144	member_joined_community	push	t	migrated
145	member_joined_community	push	t	migrated
146	member_joined_community	push	t	migrated
147	member_joined_community	push	t	migrated
148	member_joined_community	push	t	migrated
149	member_joined_community	push	t	migrated
150	member_joined_community	push	t	migrated
100	community_assigned	push	t	migrated
101	community_assigned	push	t	migrated
102	community_assigned	push	t	migrated
103	community_assigned	push	t	migrated
104	community_assigned	push	t	migrated
105	community_assigned	push	t	migrated
106	community_assigned	push	t	migrated
107	community_assigned	push	t	migrated
108	community_assigned	push	t	migrated
109	community_assigned	push	t	migrated
110	community_assigned	push	t	migrated
111	community_assigned	push	t	migrated
112	community_assigned	push	t	migrated
113	community_assigned	push	t	migrated
114	community_assigned	push	t	migrated
115	community_assigned	push	t	migrated
116	community_assigned	push	t	migrated
117	community_assigned	push	t	migrated
118	community_assigned	push	t	migrated
119	community_assigned	push	t	migrated
120	community_assigned	push	t	migrated
121	community_assigned	push	t	migrated
122	community_assigned	push	t	migrated
123	community_assigned	push	t	migrated
124	community_assigned	push	t	migrated
125	community_assigned	push	t	migrated
126	community_assigned	push	t	migrated
127	community_assigned	push	t	migrated
128	community_assigned	push	t	migrated
129	community_assigned	push	t	migrated
130	community_assigned	push	t	migrated
131	community_assigned	push	t	migrated
132	community_assigned	push	t	migrated
133	community_assigned	push	t	migrated
134	community_assigned	push	t	migrated
135	community_assigned	push	t	migrated
136	community_assigned	push	t	migrated
137	community_assigned	push	t	migrated
138	community_assigned	push	t	migrated
139	community_assigned	push	t	migrated
140	community_assigned	push	t	migrated
141	community_assigned	push	t	migrated
142	community_assigned	push	t	migrated
143	community_assigned	push	t	migrated
144	community_assigned	push	t	migrated
145	community_assigned	push	t	migrated
146	community_assigned	push	t	migrated
147	community_assigned	push	t	migrated
148	community_assigned	push	t	migrated
149	community_assigned	push	t	migrated
150	community_assigned	push	t	migrated
100	removed_from_community	push	t	migrated
101	removed_from_community	push	t	migrated
102	removed_from_community	push	t	migrated
103	removed_from_community	push	t	migrated
104	removed_from_community	push	t	migrated
105	removed_from_community	push	t	migrated
106	removed_from_community	push	t	migrated
107	removed_from_community	push	t	migrated
108	removed_from_community	push	t	migrated
109	removed_from_community	push	t	migrated
110	removed_from_community	push	t	migrated
111	removed_from_community	push	t	migrated
112	removed_from_community	push	t	migrated
113	removed_from_community	push	t	migrated
114	removed_from_community	push	t	migrated
115	removed_from_community	push	t	migrated
116	removed_from_community	push	t	migrated
117	removed_from_community	push	t	migrated
118	removed_from_community	push	t	migrated
119	removed_from_community	push	t	migrated
120	removed_from_community	push	t	migrated
121	removed_from_community	push	t	migrated
122	removed_from_community	push	t	migrated
123	removed_from_community	push	t	migrated
124	removed_from_community	push	t	migrated
125	removed_from_community	push	t	migrated
126	removed_from_community	push	t	migrated
127	removed_from_community	push	t	migrated
128	removed_from_community	push	t	migrated
129	removed_from_community	push	t	migrated
130	removed_from_community	push	t	migrated
131	removed_from_community	push	t	migrated
132	removed_from_community	push	t	migrated
133	removed_from_community	push	t	migrated
134	removed_from_community	push	t	migrated
135	removed_from_community	push	t	migrated
136	removed_from_community	push	t	migrated
137	removed_from_community	push	t	migrated
138	removed_from_community	push	t	migrated
139	removed_from_community	push	t	migrated
140	removed_from_community	push	t	migrated
141	removed_from_community	push	t	migrated
142	removed_from_community	push	t	migrated
143	removed_from_community	push	t	migrated
144	removed_from_community	push	t	migrated
145	removed_from_community	push	t	migrated
146	removed_from_community	push	t	migrated
147	removed_from_community	push	t	migrated
148	removed_from_community	push	t	migrated
149	removed_from_community	push	t	migrated
150	removed_from_community	push	t	migrated
100	removed_from_community_for_leader	push	t	migrated
101	removed_from_community_for_leader	push	t	migrated
102	removed_from_community_for_leader	push	t	migrated
103	removed_from_community_for_leader	push	t	migrated
104	removed_from_community_for_leader	push	t	migrated
105	removed_from_community_for_leader	push	t	migrated
106	removed_from_community_for_leader	push	t	migrated
107	removed_from_community_for_leader	push	t	migrated
108	removed_from_community_for_leader	push	t	migrated
109	removed_from_community_for_leader	push	t	migrated
110	removed_from_community_for_leader	push	t	migrated
111	removed_from_community_for_leader	push	t	migrated
112	removed_from_community_for_leader	push	t	migrated
113	removed_from_community_for_leader	push	t	migrated
114	removed_from_community_for_leader	push	t	migrated
115	removed_from_community_for_leader	push	t	migrated
116	removed_from_community_for_leader	push	t	migrated
117	removed_from_community_for_leader	push	t	migrated
118	removed_from_community_for_leader	push	t	migrated
119	removed_from_community_for_leader	push	t	migrated
120	removed_from_community_for_leader	push	t	migrated
121	removed_from_community_for_leader	push	t	migrated
122	removed_from_community_for_leader	push	t	migrated
123	removed_from_community_for_leader	push	t	migrated
124	removed_from_community_for_leader	push	t	migrated
125	removed_from_community_for_leader	push	t	migrated
126	removed_from_community_for_leader	push	t	migrated
127	removed_from_community_for_leader	push	t	migrated
128	removed_from_community_for_leader	push	t	migrated
129	removed_from_community_for_leader	push	t	migrated
130	removed_from_community_for_leader	push	t	migrated
131	removed_from_community_for_leader	push	t	migrated
132	removed_from_community_for_leader	push	t	migrated
133	removed_from_community_for_leader	push	t	migrated
134	removed_from_community_for_leader	push	t	migrated
135	removed_from_community_for_leader	push	t	migrated
136	removed_from_community_for_leader	push	t	migrated
137	removed_from_community_for_leader	push	t	migrated
138	removed_from_community_for_leader	push	t	migrated
139	removed_from_community_for_leader	push	t	migrated
140	removed_from_community_for_leader	push	t	migrated
141	removed_from_community_for_leader	push	t	migrated
142	removed_from_community_for_leader	push	t	migrated
143	removed_from_community_for_leader	push	t	migrated
144	removed_from_community_for_leader	push	t	migrated
145	removed_from_community_for_leader	push	t	migrated
146	removed_from_community_for_leader	push	t	migrated
147	removed_from_community_for_leader	push	t	migrated
148	removed_from_community_for_leader	push	t	migrated
149	removed_from_community_for_leader	push	t	migrated
150	removed_from_community_for_leader	push	t	migrated
100	member_left_community	push	t	migrated
101	member_left_community	push	t	migrated
102	member_left_community	push	t	migrated
103	member_left_community	push	t	migrated
104	member_left_community	push	t	migrated
105	member_left_community	push	t	migrated
106	member_left_community	push	t	migrated
107	member_left_community	push	t	migrated
108	member_left_community	push	t	migrated
109	member_left_community	push	t	migrated
110	member_left_community	push	t	migrated
111	member_left_community	push	t	migrated
112	member_left_community	push	t	migrated
113	member_left_community	push	t	migrated
114	member_left_community	push	t	migrated
115	member_left_community	push	t	migrated
116	member_left_community	push	t	migrated
117	member_left_community	push	t	migrated
118	member_left_community	push	t	migrated
119	member_left_community	push	t	migrated
120	member_left_community	push	t	migrated
121	member_left_community	push	t	migrated
122	member_left_community	push	t	migrated
123	member_left_community	push	t	migrated
124	member_left_community	push	t	migrated
125	member_left_community	push	t	migrated
126	member_left_community	push	t	migrated
127	member_left_community	push	t	migrated
128	member_left_community	push	t	migrated
129	member_left_community	push	t	migrated
130	member_left_community	push	t	migrated
131	member_left_community	push	t	migrated
132	member_left_community	push	t	migrated
133	member_left_community	push	t	migrated
134	member_left_community	push	t	migrated
135	member_left_community	push	t	migrated
136	member_left_community	push	t	migrated
137	member_left_community	push	t	migrated
138	member_left_community	push	t	migrated
139	member_left_community	push	t	migrated
140	member_left_community	push	t	migrated
141	member_left_community	push	t	migrated
142	member_left_community	push	t	migrated
143	member_left_community	push	t	migrated
144	member_left_community	push	t	migrated
145	member_left_community	push	t	migrated
146	member_left_community	push	t	migrated
147	member_left_community	push	t	migrated
148	member_left_community	push	t	migrated
149	member_left_community	push	t	migrated
150	member_left_community	push	t	migrated
100	member_suspended_removed_from_community	push	t	migrated
101	member_suspended_removed_from_community	push	t	migrated
102	member_suspended_removed_from_community	push	t	migrated
103	member_suspended_removed_from_community	push	t	migrated
104	member_suspended_removed_from_community	push	t	migrated
105	member_suspended_removed_from_community	push	t	migrated
106	member_suspended_removed_from_community	push	t	migrated
107	member_suspended_removed_from_community	push	t	migrated
108	member_suspended_removed_from_community	push	t	migrated
109	member_suspended_removed_from_community	push	t	migrated
110	member_suspended_removed_from_community	push	t	migrated
111	member_suspended_removed_from_community	push	t	migrated
112	member_suspended_removed_from_community	push	t	migrated
113	member_suspended_removed_from_community	push	t	migrated
114	member_suspended_removed_from_community	push	t	migrated
115	member_suspended_removed_from_community	push	t	migrated
116	member_suspended_removed_from_community	push	t	migrated
117	member_suspended_removed_from_community	push	t	migrated
118	member_suspended_removed_from_community	push	t	migrated
119	member_suspended_removed_from_community	push	t	migrated
120	member_suspended_removed_from_community	push	t	migrated
121	member_suspended_removed_from_community	push	t	migrated
122	member_suspended_removed_from_community	push	t	migrated
123	member_suspended_removed_from_community	push	t	migrated
124	member_suspended_removed_from_community	push	t	migrated
125	member_suspended_removed_from_community	push	t	migrated
126	member_suspended_removed_from_community	push	t	migrated
127	member_suspended_removed_from_community	push	t	migrated
128	member_suspended_removed_from_community	push	t	migrated
129	member_suspended_removed_from_community	push	t	migrated
130	member_suspended_removed_from_community	push	t	migrated
131	member_suspended_removed_from_community	push	t	migrated
132	member_suspended_removed_from_community	push	t	migrated
133	member_suspended_removed_from_community	push	t	migrated
134	member_suspended_removed_from_community	push	t	migrated
135	member_suspended_removed_from_community	push	t	migrated
136	member_suspended_removed_from_community	push	t	migrated
137	member_suspended_removed_from_community	push	t	migrated
138	member_suspended_removed_from_community	push	t	migrated
139	member_suspended_removed_from_community	push	t	migrated
140	member_suspended_removed_from_community	push	t	migrated
141	member_suspended_removed_from_community	push	t	migrated
142	member_suspended_removed_from_community	push	t	migrated
143	member_suspended_removed_from_community	push	t	migrated
144	member_suspended_removed_from_community	push	t	migrated
145	member_suspended_removed_from_community	push	t	migrated
146	member_suspended_removed_from_community	push	t	migrated
147	member_suspended_removed_from_community	push	t	migrated
148	member_suspended_removed_from_community	push	t	migrated
149	member_suspended_removed_from_community	push	t	migrated
150	member_suspended_removed_from_community	push	t	migrated
100	new_member_referred	push	t	migrated
101	new_member_referred	push	t	migrated
102	new_member_referred	push	t	migrated
103	new_member_referred	push	t	migrated
104	new_member_referred	push	t	migrated
105	new_member_referred	push	t	migrated
106	new_member_referred	push	t	migrated
107	new_member_referred	push	t	migrated
108	new_member_referred	push	t	migrated
109	new_member_referred	push	t	migrated
110	new_member_referred	push	t	migrated
111	new_member_referred	push	t	migrated
112	new_member_referred	push	t	migrated
113	new_member_referred	push	t	migrated
114	new_member_referred	push	t	migrated
115	new_member_referred	push	t	migrated
116	new_member_referred	push	t	migrated
117	new_member_referred	push	t	migrated
118	new_member_referred	push	t	migrated
119	new_member_referred	push	t	migrated
120	new_member_referred	push	t	migrated
121	new_member_referred	push	t	migrated
122	new_member_referred	push	t	migrated
123	new_member_referred	push	t	migrated
124	new_member_referred	push	t	migrated
125	new_member_referred	push	t	migrated
126	new_member_referred	push	t	migrated
127	new_member_referred	push	t	migrated
128	new_member_referred	push	t	migrated
129	new_member_referred	push	t	migrated
130	new_member_referred	push	t	migrated
131	new_member_referred	push	t	migrated
132	new_member_referred	push	t	migrated
133	new_member_referred	push	t	migrated
134	new_member_referred	push	t	migrated
135	new_member_referred	push	t	migrated
136	new_member_referred	push	t	migrated
137	new_member_referred	push	t	migrated
138	new_member_referred	push	t	migrated
139	new_member_referred	push	t	migrated
140	new_member_referred	push	t	migrated
141	new_member_referred	push	t	migrated
142	new_member_referred	push	t	migrated
143	new_member_referred	push	t	migrated
144	new_member_referred	push	t	migrated
145	new_member_referred	push	t	migrated
146	new_member_referred	push	t	migrated
147	new_member_referred	push	t	migrated
148	new_member_referred	push	t	migrated
149	new_member_referred	push	t	migrated
150	new_member_referred	push	t	migrated
100	recruiting_goals	push	t	migrated
101	recruiting_goals	push	t	migrated
102	recruiting_goals	push	t	migrated
103	recruiting_goals	push	t	migrated
104	recruiting_goals	push	t	migrated
105	recruiting_goals	push	t	migrated
106	recruiting_goals	push	t	migrated
107	recruiting_goals	push	t	migrated
108	recruiting_goals	push	t	migrated
109	recruiting_goals	push	t	migrated
110	recruiting_goals	push	t	migrated
111	recruiting_goals	push	t	migrated
112	recruiting_goals	push	t	migrated
113	recruiting_goals	push	t	migrated
114	recruiting_goals	push	t	migrated
115	recruiting_goals	push	t	migrated
116	recruiting_goals	push	t	migrated
117	recruiting_goals	push	t	migrated
118	recruiting_goals	push	t	migrated
119	recruiting_goals	push	t	migrated
120	recruiting_goals	push	t	migrated
121	recruiting_goals	push	t	migrated
122	recruiting_goals	push	t	migrated
123	recruiting_goals	push	t	migrated
124	recruiting_goals	push	t	migrated
125	recruiting_goals	push	t	migrated
126	recruiting_goals	push	t	migrated
127	recruiting_goals	push	t	migrated
128	recruiting_goals	push	t	migrated
129	recruiting_goals	push	t	migrated
130	recruiting_goals	push	t	migrated
131	recruiting_goals	push	t	migrated
132	recruiting_goals	push	t	migrated
133	recruiting_goals	push	t	migrated
134	recruiting_goals	push	t	migrated
135	recruiting_goals	push	t	migrated
136	recruiting_goals	push	t	migrated
137	recruiting_goals	push	t	migrated
138	recruiting_goals	push	t	migrated
139	recruiting_goals	push	t	migrated
140	recruiting_goals	push	t	migrated
141	recruiting_goals	push	t	migrated
142	recruiting_goals	push	t	migrated
143	recruiting_goals	push	t	migrated
144	recruiting_goals	push	t	migrated
145	recruiting_goals	push	t	migrated
146	recruiting_goals	push	t	migrated
147	recruiting_goals	push	t	migrated
148	recruiting_goals	push	t	migrated
149	recruiting_goals	push	t	migrated
150	recruiting_goals	push	t	migrated
100	community_invite_created	push	t	migrated
101	community_invite_created	push	t	migrated
102	community_invite_created	push	t	migrated
103	community_invite_created	push	t	migrated
104	community_invite_created	push	t	migrated
105	community_invite_created	push	t	migrated
106	community_invite_created	push	t	migrated
107	community_invite_created	push	t	migrated
108	community_invite_created	push	t	migrated
109	community_invite_created	push	t	migrated
110	community_invite_created	push	t	migrated
111	community_invite_created	push	t	migrated
112	community_invite_created	push	t	migrated
113	community_invite_created	push	t	migrated
114	community_invite_created	push	t	migrated
115	community_invite_created	push	t	migrated
116	community_invite_created	push	t	migrated
117	community_invite_created	push	t	migrated
118	community_invite_created	push	t	migrated
119	community_invite_created	push	t	migrated
120	community_invite_created	push	t	migrated
121	community_invite_created	push	t	migrated
122	community_invite_created	push	t	migrated
123	community_invite_created	push	t	migrated
124	community_invite_created	push	t	migrated
125	community_invite_created	push	t	migrated
126	community_invite_created	push	t	migrated
127	community_invite_created	push	t	migrated
128	community_invite_created	push	t	migrated
129	community_invite_created	push	t	migrated
130	community_invite_created	push	t	migrated
131	community_invite_created	push	t	migrated
132	community_invite_created	push	t	migrated
133	community_invite_created	push	t	migrated
134	community_invite_created	push	t	migrated
135	community_invite_created	push	t	migrated
136	community_invite_created	push	t	migrated
137	community_invite_created	push	t	migrated
138	community_invite_created	push	t	migrated
139	community_invite_created	push	t	migrated
140	community_invite_created	push	t	migrated
141	community_invite_created	push	t	migrated
142	community_invite_created	push	t	migrated
143	community_invite_created	push	t	migrated
144	community_invite_created	push	t	migrated
145	community_invite_created	push	t	migrated
146	community_invite_created	push	t	migrated
147	community_invite_created	push	t	migrated
148	community_invite_created	push	t	migrated
149	community_invite_created	push	t	migrated
150	community_invite_created	push	t	migrated
100	community_invite_accepted	push	t	migrated
101	community_invite_accepted	push	t	migrated
102	community_invite_accepted	push	t	migrated
103	community_invite_accepted	push	t	migrated
104	community_invite_accepted	push	t	migrated
105	community_invite_accepted	push	t	migrated
106	community_invite_accepted	push	t	migrated
107	community_invite_accepted	push	t	migrated
108	community_invite_accepted	push	t	migrated
109	community_invite_accepted	push	t	migrated
110	community_invite_accepted	push	t	migrated
111	community_invite_accepted	push	t	migrated
112	community_invite_accepted	push	t	migrated
113	community_invite_accepted	push	t	migrated
114	community_invite_accepted	push	t	migrated
115	community_invite_accepted	push	t	migrated
116	community_invite_accepted	push	t	migrated
117	community_invite_accepted	push	t	migrated
118	community_invite_accepted	push	t	migrated
119	community_invite_accepted	push	t	migrated
120	community_invite_accepted	push	t	migrated
121	community_invite_accepted	push	t	migrated
122	community_invite_accepted	push	t	migrated
123	community_invite_accepted	push	t	migrated
124	community_invite_accepted	push	t	migrated
125	community_invite_accepted	push	t	migrated
126	community_invite_accepted	push	t	migrated
127	community_invite_accepted	push	t	migrated
128	community_invite_accepted	push	t	migrated
129	community_invite_accepted	push	t	migrated
130	community_invite_accepted	push	t	migrated
131	community_invite_accepted	push	t	migrated
132	community_invite_accepted	push	t	migrated
133	community_invite_accepted	push	t	migrated
134	community_invite_accepted	push	t	migrated
135	community_invite_accepted	push	t	migrated
136	community_invite_accepted	push	t	migrated
137	community_invite_accepted	push	t	migrated
138	community_invite_accepted	push	t	migrated
139	community_invite_accepted	push	t	migrated
140	community_invite_accepted	push	t	migrated
141	community_invite_accepted	push	t	migrated
142	community_invite_accepted	push	t	migrated
143	community_invite_accepted	push	t	migrated
144	community_invite_accepted	push	t	migrated
145	community_invite_accepted	push	t	migrated
146	community_invite_accepted	push	t	migrated
147	community_invite_accepted	push	t	migrated
148	community_invite_accepted	push	t	migrated
149	community_invite_accepted	push	t	migrated
150	community_invite_accepted	push	t	migrated
100	community_invite_rejected	push	t	migrated
101	community_invite_rejected	push	t	migrated
102	community_invite_rejected	push	t	migrated
103	community_invite_rejected	push	t	migrated
104	community_invite_rejected	push	t	migrated
105	community_invite_rejected	push	t	migrated
106	community_invite_rejected	push	t	migrated
107	community_invite_rejected	push	t	migrated
108	community_invite_rejected	push	t	migrated
109	community_invite_rejected	push	t	migrated
110	community_invite_rejected	push	t	migrated
111	community_invite_rejected	push	t	migrated
112	community_invite_rejected	push	t	migrated
113	community_invite_rejected	push	t	migrated
114	community_invite_rejected	push	t	migrated
115	community_invite_rejected	push	t	migrated
116	community_invite_rejected	push	t	migrated
117	community_invite_rejected	push	t	migrated
118	community_invite_rejected	push	t	migrated
119	community_invite_rejected	push	t	migrated
120	community_invite_rejected	push	t	migrated
121	community_invite_rejected	push	t	migrated
122	community_invite_rejected	push	t	migrated
123	community_invite_rejected	push	t	migrated
124	community_invite_rejected	push	t	migrated
125	community_invite_rejected	push	t	migrated
126	community_invite_rejected	push	t	migrated
127	community_invite_rejected	push	t	migrated
128	community_invite_rejected	push	t	migrated
129	community_invite_rejected	push	t	migrated
130	community_invite_rejected	push	t	migrated
131	community_invite_rejected	push	t	migrated
132	community_invite_rejected	push	t	migrated
133	community_invite_rejected	push	t	migrated
134	community_invite_rejected	push	t	migrated
135	community_invite_rejected	push	t	migrated
136	community_invite_rejected	push	t	migrated
137	community_invite_rejected	push	t	migrated
138	community_invite_rejected	push	t	migrated
139	community_invite_rejected	push	t	migrated
140	community_invite_rejected	push	t	migrated
141	community_invite_rejected	push	t	migrated
142	community_invite_rejected	push	t	migrated
143	community_invite_rejected	push	t	migrated
144	community_invite_rejected	push	t	migrated
145	community_invite_rejected	push	t	migrated
146	community_invite_rejected	push	t	migrated
147	community_invite_rejected	push	t	migrated
148	community_invite_rejected	push	t	migrated
149	community_invite_rejected	push	t	migrated
150	community_invite_rejected	push	t	migrated
100	community_invite_request_created	push	t	migrated
101	community_invite_request_created	push	t	migrated
102	community_invite_request_created	push	t	migrated
103	community_invite_request_created	push	t	migrated
104	community_invite_request_created	push	t	migrated
105	community_invite_request_created	push	t	migrated
106	community_invite_request_created	push	t	migrated
107	community_invite_request_created	push	t	migrated
108	community_invite_request_created	push	t	migrated
109	community_invite_request_created	push	t	migrated
110	community_invite_request_created	push	t	migrated
111	community_invite_request_created	push	t	migrated
112	community_invite_request_created	push	t	migrated
113	community_invite_request_created	push	t	migrated
114	community_invite_request_created	push	t	migrated
115	community_invite_request_created	push	t	migrated
116	community_invite_request_created	push	t	migrated
117	community_invite_request_created	push	t	migrated
118	community_invite_request_created	push	t	migrated
119	community_invite_request_created	push	t	migrated
120	community_invite_request_created	push	t	migrated
121	community_invite_request_created	push	t	migrated
122	community_invite_request_created	push	t	migrated
123	community_invite_request_created	push	t	migrated
124	community_invite_request_created	push	t	migrated
125	community_invite_request_created	push	t	migrated
126	community_invite_request_created	push	t	migrated
127	community_invite_request_created	push	t	migrated
128	community_invite_request_created	push	t	migrated
129	community_invite_request_created	push	t	migrated
130	community_invite_request_created	push	t	migrated
131	community_invite_request_created	push	t	migrated
132	community_invite_request_created	push	t	migrated
133	community_invite_request_created	push	t	migrated
134	community_invite_request_created	push	t	migrated
135	community_invite_request_created	push	t	migrated
136	community_invite_request_created	push	t	migrated
137	community_invite_request_created	push	t	migrated
138	community_invite_request_created	push	t	migrated
139	community_invite_request_created	push	t	migrated
140	community_invite_request_created	push	t	migrated
141	community_invite_request_created	push	t	migrated
142	community_invite_request_created	push	t	migrated
143	community_invite_request_created	push	t	migrated
144	community_invite_request_created	push	t	migrated
145	community_invite_request_created	push	t	migrated
146	community_invite_request_created	push	t	migrated
147	community_invite_request_created	push	t	migrated
148	community_invite_request_created	push	t	migrated
149	community_invite_request_created	push	t	migrated
150	community_invite_request_created	push	t	migrated
100	community_invite_request_approved	push	t	migrated
101	community_invite_request_approved	push	t	migrated
102	community_invite_request_approved	push	t	migrated
103	community_invite_request_approved	push	t	migrated
104	community_invite_request_approved	push	t	migrated
105	community_invite_request_approved	push	t	migrated
106	community_invite_request_approved	push	t	migrated
107	community_invite_request_approved	push	t	migrated
108	community_invite_request_approved	push	t	migrated
109	community_invite_request_approved	push	t	migrated
110	community_invite_request_approved	push	t	migrated
111	community_invite_request_approved	push	t	migrated
112	community_invite_request_approved	push	t	migrated
113	community_invite_request_approved	push	t	migrated
114	community_invite_request_approved	push	t	migrated
115	community_invite_request_approved	push	t	migrated
116	community_invite_request_approved	push	t	migrated
117	community_invite_request_approved	push	t	migrated
118	community_invite_request_approved	push	t	migrated
119	community_invite_request_approved	push	t	migrated
120	community_invite_request_approved	push	t	migrated
121	community_invite_request_approved	push	t	migrated
122	community_invite_request_approved	push	t	migrated
123	community_invite_request_approved	push	t	migrated
124	community_invite_request_approved	push	t	migrated
125	community_invite_request_approved	push	t	migrated
126	community_invite_request_approved	push	t	migrated
127	community_invite_request_approved	push	t	migrated
128	community_invite_request_approved	push	t	migrated
129	community_invite_request_approved	push	t	migrated
130	community_invite_request_approved	push	t	migrated
131	community_invite_request_approved	push	t	migrated
132	community_invite_request_approved	push	t	migrated
133	community_invite_request_approved	push	t	migrated
134	community_invite_request_approved	push	t	migrated
135	community_invite_request_approved	push	t	migrated
136	community_invite_request_approved	push	t	migrated
137	community_invite_request_approved	push	t	migrated
138	community_invite_request_approved	push	t	migrated
139	community_invite_request_approved	push	t	migrated
140	community_invite_request_approved	push	t	migrated
141	community_invite_request_approved	push	t	migrated
142	community_invite_request_approved	push	t	migrated
143	community_invite_request_approved	push	t	migrated
144	community_invite_request_approved	push	t	migrated
145	community_invite_request_approved	push	t	migrated
146	community_invite_request_approved	push	t	migrated
147	community_invite_request_approved	push	t	migrated
148	community_invite_request_approved	push	t	migrated
149	community_invite_request_approved	push	t	migrated
150	community_invite_request_approved	push	t	migrated
100	community_invite_request_rejected	push	t	migrated
101	community_invite_request_rejected	push	t	migrated
102	community_invite_request_rejected	push	t	migrated
103	community_invite_request_rejected	push	t	migrated
104	community_invite_request_rejected	push	t	migrated
105	community_invite_request_rejected	push	t	migrated
106	community_invite_request_rejected	push	t	migrated
107	community_invite_request_rejected	push	t	migrated
108	community_invite_request_rejected	push	t	migrated
109	community_invite_request_rejected	push	t	migrated
110	community_invite_request_rejected	push	t	migrated
111	community_invite_request_rejected	push	t	migrated
112	community_invite_request_rejected	push	t	migrated
113	community_invite_request_rejected	push	t	migrated
114	community_invite_request_rejected	push	t	migrated
115	community_invite_request_rejected	push	t	migrated
116	community_invite_request_rejected	push	t	migrated
117	community_invite_request_rejected	push	t	migrated
118	community_invite_request_rejected	push	t	migrated
119	community_invite_request_rejected	push	t	migrated
120	community_invite_request_rejected	push	t	migrated
121	community_invite_request_rejected	push	t	migrated
122	community_invite_request_rejected	push	t	migrated
123	community_invite_request_rejected	push	t	migrated
124	community_invite_request_rejected	push	t	migrated
125	community_invite_request_rejected	push	t	migrated
126	community_invite_request_rejected	push	t	migrated
127	community_invite_request_rejected	push	t	migrated
128	community_invite_request_rejected	push	t	migrated
129	community_invite_request_rejected	push	t	migrated
130	community_invite_request_rejected	push	t	migrated
131	community_invite_request_rejected	push	t	migrated
132	community_invite_request_rejected	push	t	migrated
133	community_invite_request_rejected	push	t	migrated
134	community_invite_request_rejected	push	t	migrated
135	community_invite_request_rejected	push	t	migrated
136	community_invite_request_rejected	push	t	migrated
137	community_invite_request_rejected	push	t	migrated
138	community_invite_request_rejected	push	t	migrated
139	community_invite_request_rejected	push	t	migrated
140	community_invite_request_rejected	push	t	migrated
141	community_invite_request_rejected	push	t	migrated
142	community_invite_request_rejected	push	t	migrated
143	community_invite_request_rejected	push	t	migrated
144	community_invite_request_rejected	push	t	migrated
145	community_invite_request_rejected	push	t	migrated
146	community_invite_request_rejected	push	t	migrated
147	community_invite_request_rejected	push	t	migrated
148	community_invite_request_rejected	push	t	migrated
149	community_invite_request_rejected	push	t	migrated
150	community_invite_request_rejected	push	t	migrated
100	onetime_invite_request_created	push	t	migrated
101	onetime_invite_request_created	push	t	migrated
102	onetime_invite_request_created	push	t	migrated
103	onetime_invite_request_created	push	t	migrated
104	onetime_invite_request_created	push	t	migrated
105	onetime_invite_request_created	push	t	migrated
106	onetime_invite_request_created	push	t	migrated
107	onetime_invite_request_created	push	t	migrated
108	onetime_invite_request_created	push	t	migrated
109	onetime_invite_request_created	push	t	migrated
110	onetime_invite_request_created	push	t	migrated
111	onetime_invite_request_created	push	t	migrated
112	onetime_invite_request_created	push	t	migrated
113	onetime_invite_request_created	push	t	migrated
114	onetime_invite_request_created	push	t	migrated
115	onetime_invite_request_created	push	t	migrated
116	onetime_invite_request_created	push	t	migrated
117	onetime_invite_request_created	push	t	migrated
118	onetime_invite_request_created	push	t	migrated
119	onetime_invite_request_created	push	t	migrated
120	onetime_invite_request_created	push	t	migrated
121	onetime_invite_request_created	push	t	migrated
122	onetime_invite_request_created	push	t	migrated
123	onetime_invite_request_created	push	t	migrated
124	onetime_invite_request_created	push	t	migrated
125	onetime_invite_request_created	push	t	migrated
126	onetime_invite_request_created	push	t	migrated
127	onetime_invite_request_created	push	t	migrated
128	onetime_invite_request_created	push	t	migrated
129	onetime_invite_request_created	push	t	migrated
130	onetime_invite_request_created	push	t	migrated
131	onetime_invite_request_created	push	t	migrated
132	onetime_invite_request_created	push	t	migrated
133	onetime_invite_request_created	push	t	migrated
134	onetime_invite_request_created	push	t	migrated
135	onetime_invite_request_created	push	t	migrated
136	onetime_invite_request_created	push	t	migrated
137	onetime_invite_request_created	push	t	migrated
138	onetime_invite_request_created	push	t	migrated
139	onetime_invite_request_created	push	t	migrated
140	onetime_invite_request_created	push	t	migrated
141	onetime_invite_request_created	push	t	migrated
142	onetime_invite_request_created	push	t	migrated
143	onetime_invite_request_created	push	t	migrated
144	onetime_invite_request_created	push	t	migrated
145	onetime_invite_request_created	push	t	migrated
146	onetime_invite_request_created	push	t	migrated
147	onetime_invite_request_created	push	t	migrated
148	onetime_invite_request_created	push	t	migrated
149	onetime_invite_request_created	push	t	migrated
150	onetime_invite_request_created	push	t	migrated
100	onetime_invite_request_approved	push	t	migrated
101	onetime_invite_request_approved	push	t	migrated
102	onetime_invite_request_approved	push	t	migrated
103	onetime_invite_request_approved	push	t	migrated
104	onetime_invite_request_approved	push	t	migrated
105	onetime_invite_request_approved	push	t	migrated
106	onetime_invite_request_approved	push	t	migrated
107	onetime_invite_request_approved	push	t	migrated
108	onetime_invite_request_approved	push	t	migrated
109	onetime_invite_request_approved	push	t	migrated
110	onetime_invite_request_approved	push	t	migrated
111	onetime_invite_request_approved	push	t	migrated
112	onetime_invite_request_approved	push	t	migrated
113	onetime_invite_request_approved	push	t	migrated
114	onetime_invite_request_approved	push	t	migrated
115	onetime_invite_request_approved	push	t	migrated
116	onetime_invite_request_approved	push	t	migrated
117	onetime_invite_request_approved	push	t	migrated
118	onetime_invite_request_approved	push	t	migrated
119	onetime_invite_request_approved	push	t	migrated
120	onetime_invite_request_approved	push	t	migrated
121	onetime_invite_request_approved	push	t	migrated
122	onetime_invite_request_approved	push	t	migrated
123	onetime_invite_request_approved	push	t	migrated
124	onetime_invite_request_approved	push	t	migrated
125	onetime_invite_request_approved	push	t	migrated
126	onetime_invite_request_approved	push	t	migrated
127	onetime_invite_request_approved	push	t	migrated
128	onetime_invite_request_approved	push	t	migrated
129	onetime_invite_request_approved	push	t	migrated
130	onetime_invite_request_approved	push	t	migrated
131	onetime_invite_request_approved	push	t	migrated
132	onetime_invite_request_approved	push	t	migrated
133	onetime_invite_request_approved	push	t	migrated
134	onetime_invite_request_approved	push	t	migrated
135	onetime_invite_request_approved	push	t	migrated
136	onetime_invite_request_approved	push	t	migrated
137	onetime_invite_request_approved	push	t	migrated
138	onetime_invite_request_approved	push	t	migrated
139	onetime_invite_request_approved	push	t	migrated
140	onetime_invite_request_approved	push	t	migrated
141	onetime_invite_request_approved	push	t	migrated
142	onetime_invite_request_approved	push	t	migrated
143	onetime_invite_request_approved	push	t	migrated
144	onetime_invite_request_approved	push	t	migrated
145	onetime_invite_request_approved	push	t	migrated
146	onetime_invite_request_approved	push	t	migrated
147	onetime_invite_request_approved	push	t	migrated
148	onetime_invite_request_approved	push	t	migrated
149	onetime_invite_request_approved	push	t	migrated
150	onetime_invite_request_approved	push	t	migrated
100	onetime_invite_request_rejected	push	t	migrated
101	onetime_invite_request_rejected	push	t	migrated
102	onetime_invite_request_rejected	push	t	migrated
103	onetime_invite_request_rejected	push	t	migrated
104	onetime_invite_request_rejected	push	t	migrated
105	onetime_invite_request_rejected	push	t	migrated
106	onetime_invite_request_rejected	push	t	migrated
107	onetime_invite_request_rejected	push	t	migrated
108	onetime_invite_request_rejected	push	t	migrated
109	onetime_invite_request_rejected	push	t	migrated
110	onetime_invite_request_rejected	push	t	migrated
111	onetime_invite_request_rejected	push	t	migrated
112	onetime_invite_request_rejected	push	t	migrated
113	onetime_invite_request_rejected	push	t	migrated
114	onetime_invite_request_rejected	push	t	migrated
115	onetime_invite_request_rejected	push	t	migrated
116	onetime_invite_request_rejected	push	t	migrated
117	onetime_invite_request_rejected	push	t	migrated
118	onetime_invite_request_rejected	push	t	migrated
119	onetime_invite_request_rejected	push	t	migrated
120	onetime_invite_request_rejected	push	t	migrated
121	onetime_invite_request_rejected	push	t	migrated
122	onetime_invite_request_rejected	push	t	migrated
123	onetime_invite_request_rejected	push	t	migrated
124	onetime_invite_request_rejected	push	t	migrated
125	onetime_invite_request_rejected	push	t	migrated
126	onetime_invite_request_rejected	push	t	migrated
127	onetime_invite_request_rejected	push	t	migrated
128	onetime_invite_request_rejected	push	t	migrated
129	onetime_invite_request_rejected	push	t	migrated
130	onetime_invite_request_rejected	push	t	migrated
131	onetime_invite_request_rejected	push	t	migrated
132	onetime_invite_request_rejected	push	t	migrated
133	onetime_invite_request_rejected	push	t	migrated
134	onetime_invite_request_rejected	push	t	migrated
135	onetime_invite_request_rejected	push	t	migrated
136	onetime_invite_request_rejected	push	t	migrated
137	onetime_invite_request_rejected	push	t	migrated
138	onetime_invite_request_rejected	push	t	migrated
139	onetime_invite_request_rejected	push	t	migrated
140	onetime_invite_request_rejected	push	t	migrated
141	onetime_invite_request_rejected	push	t	migrated
142	onetime_invite_request_rejected	push	t	migrated
143	onetime_invite_request_rejected	push	t	migrated
144	onetime_invite_request_rejected	push	t	migrated
145	onetime_invite_request_rejected	push	t	migrated
146	onetime_invite_request_rejected	push	t	migrated
147	onetime_invite_request_rejected	push	t	migrated
148	onetime_invite_request_rejected	push	t	migrated
149	onetime_invite_request_rejected	push	t	migrated
150	onetime_invite_request_rejected	push	t	migrated
\.


--
-- Data for Name: oauth_account; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.oauth_account (id, "userId", provider, subject, email, "createdAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: onetime_invite_request; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.onetime_invite_request (id, invitee, "inviteeDescription", "createdAt", "invitingUserId", "communityId", status) FROM stdin;
\.


--
-- Data for Name: otp_challenge; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.otp_challenge (id, purpose, channel, destination, "browserTokenHash", "codeDigest", "wrongAttempts", "expiresAt", "createdAt", "userId") FROM stdin;
\.


--
-- Data for Name: otp_rate_event; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.otp_rate_event (id, bucket, "createdAt") FROM stdin;
\.


--
-- Data for Name: participant; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.participant (id, role, state, "joinedAt", "createdAt", "updatedAt", "conversationId", "userId", "lastReadMessageId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: personal_action_reminder; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.personal_action_reminder (id, "sentAt", "createdAt", "memberActionEventId", "userId", "groupId", "skippedForCompletion") FROM stdin;
\.


--
-- Data for Name: post_authors_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.post_authors_user ("postId", "userId") FROM stdin;
100	100
101	109
102	116
103	101
104	105
\.


--
-- Data for Name: post_experts_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.post_experts_user ("postId", "userId") FROM stdin;
\.


--
-- Data for Name: post_likes_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.post_likes_user ("postId", "userId") FROM stdin;
100	104
100	110
100	116
100	122
100	128
100	134
100	140
100	146
101	103
101	109
101	115
101	121
101	127
101	133
101	139
101	145
102	102
102	108
102	114
102	120
102	126
102	132
102	138
102	144
102	150
103	101
103	107
103	113
103	119
103	125
103	131
103	137
103	143
103	149
104	100
104	106
104	112
104	118
104	124
104	130
104	136
104	142
104	148
\.


--
-- Data for Name: prefill_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.prefill_user (id, "firstName", "lastName", email, phone, "cityId") FROM stdin;
\.


--
-- Data for Name: push; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.push (id, "expoPushToken", "createdAt", body, screen, "updatedAt", "receiptId", "ticketStatus", "receiptStatus", "errorCode", "errorMessage", "lastCheckedStatusAt", "idempotencyKey", "notificationId", "actionEventNotifId", "unreadContentId", "openedAt", "userId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: recent_search; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recent_search (id, "objectId", "objectType", "userId", "createdAt") FROM stdin;
\.


--
-- Data for Name: reminder_group_users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.reminder_group_users ("reminderGroupId", "userId") FROM stdin;
\.


--
-- Data for Name: share_url; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.share_url (id, url, "createdAt", "updatedAt", "userId", "actionId", sid, "externalTargetId", duplicate, label, "campaignId", kind, "inviteAssignmentKind", "inviteAssignmentCommunityId", "deletedAt") FROM stdin;
\.


--
-- Data for Name: spent_token; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.spent_token (hash, "expiresAt") FROM stdin;
\.


--
-- Data for Name: suite_partition; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.suite_partition ("suiteId", "createdById", "createdAt", "launchFailedAt", "launchFailure") FROM stdin;
\.


--
-- Data for Name: suite_partition_version; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.suite_partition_version (id, "suiteId", parts, "savedById", "createdAt") FROM stdin;
\.


--
-- Data for Name: suite_partition_pin; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.suite_partition_pin (id, "suiteId", "partitionVersionId", "formulaVersionIds", "listVersionIds", "pinnedAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: suite_partition_placement; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.suite_partition_placement (id, "suiteId", "userId", "partId", "pinId", trace, "placedAt") FROM stdin;
\.


--
-- Data for Name: tag_general_updates_general_update; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tag_general_updates_general_update ("tagId", "generalUpdateId") FROM stdin;
\.


--
-- Data for Name: tag_participating_in_action; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tag_participating_in_action ("actionId", "tagId") FROM stdin;
\.


--
-- Data for Name: tag_users_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tag_users_user ("userId", "tagId") FROM stdin;
120	17b76614-3266-4aa4-87c8-2f29516253c1
133	17b76614-3266-4aa4-87c8-2f29516253c1
141	17b76614-3266-4aa4-87c8-2f29516253c1
\.


--
-- Data for Name: user_action; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_action (id, status, "createdAt", "updatedAt", "dateCommitted", "dateCompleted", deadline, "userId", "actionId") FROM stdin;
\.


--
-- Data for Name: user_away_range; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_away_range (id, "userId", "startDate", "endDate", note, reason, "updatedAt", "createdAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: user_device; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_device ("deviceType", "expoPushToken", "updatedAt", "createdAt", "userId", id, "badgeCount", "badgeCountComputedAt", "taskBadgePushes", "deletedAt") FROM stdin;
\.


--
-- Data for Name: video; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.video (id, key, "originalFilename", mime, size, "dateCreated", "dateUpdated", "deletedAt") FROM stdin;
\.


--
-- Data for Name: waitlist_browser; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist_browser ("tokenHash", "entryId", "expiresAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: waitlist_cohort; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist_cohort (id, name, filter, "createdAt", "updatedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: waitlist_email_batch; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist_email_batch (id, "requestId", subject, body, mobilize, "includeClaimed", "staffUserId", "createdAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: waitlist_email_recipient; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist_email_recipient (id, "batchId", "entryId", status, "skipReason", "inviteId", "renderedSubject", "renderedHtml", error, "attemptedAt", "acceptedAt", "updatedAt", "deletedAt", "attemptId") FROM stdin;
\.


--
-- Data for Name: waitlist_email_template; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist_email_template (id, name, subject, body, "createdAt", "updatedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: waitlist_entry_action; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist_entry_action (id, "entryId", kind, "staffUserId", "createdAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: waitlist_tag; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist_tag (id, name, "createdAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: waitlist_entry_tag; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist_entry_tag ("entryId", "tagId", "createdAt") FROM stdin;
\.


--
-- Data for Name: waitlist_mail_allowance; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.waitlist_mail_allowance (email, "claimedAt", "deletedAt") FROM stdin;
\.


--
-- Data for Name: web_handoff; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.web_handoff ("codeHash", "userId", "expiresAt") FROM stdin;
\.


--
-- Name: action_activity_comment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_activity_comment_id_seq', 1, false);


--
-- Name: action_activity_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_activity_id_seq', 513, false);


--
-- Name: action_cohort_decision_correction_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_cohort_decision_correction_id_seq', 1, false);


--
-- Name: action_cohort_decision_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_cohort_decision_id_seq', 1, false);


--
-- Name: action_event_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_event_id_seq', 1032, false);


--
-- Name: action_event_notif_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_event_notif_id_seq', 1, false);


--
-- Name: action_form_assignment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_form_assignment_id_seq', 1, false);


--
-- Name: action_form_variant_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_form_variant_id_seq', 1, false);


--
-- Name: action_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_id_seq', 109, false);


--
-- Name: action_partnership_note_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_partnership_note_id_seq', 1, false);


--
-- Name: action_partnership_response_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_partnership_response_id_seq', 1, false);


--
-- Name: action_reminder_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_reminder_id_seq', 1, false);


--
-- Name: action_reviewer_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_reviewer_id_seq', 1, false);


--
-- Name: action_stats_record_computation_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_stats_record_computation_seq', 1, false);


--
-- Name: action_stats_record_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_stats_record_id_seq', 1, false);


--
-- Name: action_suite_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_suite_id_seq', 106, false);


--
-- Name: action_update_exposure_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_update_exposure_id_seq', 1, false);


--
-- Name: action_update_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.action_update_id_seq', 105, false);


--
-- Name: action_usersJoinedComputation_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public."action_usersJoinedComputation_seq"', 45, false);


--
-- Name: ai_detection_result_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ai_detection_result_id_seq', 1, false);


--
-- Name: ambassador_invite_goal_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ambassador_invite_goal_id_seq', 1, false);


--
-- Name: ambassador_program_interaction_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ambassador_program_interaction_id_seq', 1, false);


--
-- Name: ambassador_program_member_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ambassador_program_member_id_seq', 1, false);


--
-- Name: campaign_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.campaign_id_seq', 1, false);


--
-- Name: cluster_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.cluster_id_seq', 1, false);


--
-- Name: comment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.comment_id_seq', 1019, false);


--
-- Name: communique_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.communique_id_seq', 1, false);


--
-- Name: community_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.community_id_seq', 6, false);


--
-- Name: community_invite_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.community_invite_id_seq', 1, false);


--
-- Name: contract_event_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.contract_event_id_seq', 52, false);


--
-- Name: contract_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.contract_id_seq', 2, false);


--
-- Name: conversation_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.conversation_id_seq', 1, false);


--
-- Name: custom_link_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.custom_link_id_seq', 1, false);


--
-- Name: custom_validator_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.custom_validator_id_seq', 29, false);


--
-- Name: daily_stats_record_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.daily_stats_record_id_seq', 1, false);


--
-- Name: editable_content_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.editable_content_id_seq', 1024, false);


--
-- Name: experiment_assignment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.experiment_assignment_id_seq', 1, false);


--
-- Name: external_share_target_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.external_share_target_id_seq', 1, false);


--
-- Name: follow_up_form_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.follow_up_form_id_seq', 1, false);


--
-- Name: form_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.form_id_seq', 1009, false);


--
-- Name: form_response_draft_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.form_response_draft_id_seq', 1, false);


--
-- Name: form_response_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.form_response_id_seq', 1, false);


--
-- Name: form_row_assignment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.form_row_assignment_id_seq', 1, false);


--
-- Name: form_snapshot_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.form_snapshot_id_seq', 2005, false);


--
-- Name: formula_version_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.formula_version_id_seq', 1, false);


--
-- Name: friend_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.friend_id_seq', 146, false);


--
-- Name: general_update_activity_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.general_update_activity_id_seq', 1, false);


--
-- Name: general_update_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.general_update_id_seq', 1, false);


--
-- Name: group_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.group_id_seq', 4, false);


--
-- Name: hosted_doc_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.hosted_doc_id_seq', 1, false);


--
-- Name: link_opening_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.link_opening_id_seq', 1, false);


--
-- Name: mail_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mail_id_seq', 1, false);


--
-- Name: member_list_version_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.member_list_version_id_seq', 1, false);


--
-- Name: message_tracking_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.message_tracking_id_seq', 1, false);


--
-- Name: migrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.migrations_id_seq', 512, false);


--
-- Name: mms_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mms_id_seq', 1, false);


--
-- Name: mms_media_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mms_media_id_seq', 1, false);


--
-- Name: mms_thread_event_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mms_thread_event_id_seq', 1, false);


--
-- Name: notification_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.notification_id_seq', 270, false);


--
-- Name: oauth_account_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.oauth_account_id_seq', 1, false);


--
-- Name: onetime_invite_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.onetime_invite_id_seq', 1, false);


--
-- Name: onetime_invite_request_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.onetime_invite_request_id_seq', 1, false);


--
-- Name: otp_rate_event_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.otp_rate_event_id_seq', 1, false);


--
-- Name: participant_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.participant_id_seq', 1, false);


--
-- Name: personal_action_reminder_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.personal_action_reminder_id_seq', 1, false);


--
-- Name: post_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.post_id_seq', 105, false);


--
-- Name: post_tag_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.post_tag_id_seq', 1, false);


--
-- Name: prefill_user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.prefill_user_id_seq', 1, false);


--
-- Name: project_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.project_id_seq', 1, false);


--
-- Name: push_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.push_id_seq', 1, false);


--
-- Name: recent_search_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.recent_search_id_seq', 1, false);


--
-- Name: reminder_group_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.reminder_group_id_seq', 1, false);


--
-- Name: suite_partition_pin_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.suite_partition_pin_id_seq', 1, false);


--
-- Name: suite_partition_placement_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.suite_partition_placement_id_seq', 1, false);


--
-- Name: suite_partition_version_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.suite_partition_version_id_seq', 1, false);


--
-- Name: unread_content_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.unread_content_id_seq', 1, false);


--
-- Name: user_action_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.user_action_id_seq', 1, false);


--
-- Name: user_away_range_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.user_away_range_id_seq', 1, false);


--
-- Name: user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.user_id_seq', 151, false);


--
-- Name: video_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.video_id_seq', 1, false);


--
-- Name: waitlist_cohort_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.waitlist_cohort_id_seq', 1, false);


--
-- Name: waitlist_email_batch_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.waitlist_email_batch_id_seq', 1, false);


--
-- Name: waitlist_email_recipient_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.waitlist_email_recipient_id_seq', 1, false);


--
-- Name: waitlist_email_template_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.waitlist_email_template_id_seq', 1, false);


--
-- Name: waitlist_entry_action_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.waitlist_entry_action_id_seq', 1, false);


--
-- Name: waitlist_entry_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.waitlist_entry_id_seq', 1, false);


--
-- Name: waitlist_link_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.waitlist_link_id_seq', 1, false);


--
-- Name: waitlist_tag_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.waitlist_tag_id_seq', 1, false);


--
-- PostgreSQL database dump complete
--

\unrestrict JTmjao9fMdwVMntnFRhiatl6LiM5YNoVUg1tgBloAcznF3B5u1iGpYb9322yJBz

