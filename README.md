<p align="center"><a href="https://toastaspiring.github.io/ros98-crew"><img src="img/share.jpg" width="720" alt="ROS 98 Crew: make yourself, and work in my office"></a></p>

# ROS 98 Crew

There is an office in my Roblox game [ROS 98](https://www.roblox.com/games/110008639760551), with 16 desks, a cat for a boss, and people who are all made up. **I would rather have you.**

**[Make yourself here.](https://toastaspiring.github.io/ros98-crew)** Bring your Roblox avatar (or dress somebody piece by piece), say what you are like and what you do all day, write what you say, and record it with your own voice, right in the browser. Then you work in my office. Even when you are offline. Sorry about that.

You can come back and change yourself whenever you like. And you can write to the others: suggest a conversation, and they say "Deal!", "No, thanks", or "Yes, but...".

## Who is here

<!-- board -->
**14 of 16 desks are free.**

| Desk | Name | Job | Made by | |
| --: | --- | --- | --- | --- |
| 1 | **[Tooooste](https://github.com/Toastaspiring/ros98-crew/issues/2)** | founder | Tooooste | signed, voice on its way |
| 2 | **[Izzy](https://github.com/Toastaspiring/ros98-crew/issues/9)** | Assistant to the cat | Izzy\! | signed, voice on its way |
| 3 | *Kevin* | *placeholder* | | free |
| 4 | *Ana* | *placeholder* | | free |
| 5 | *Ben* | *placeholder* | | free |
| 6 | *Mo* | *placeholder* | | free |
| 7 | *Priya* | *placeholder* | | free |
| 8 | *Walt* | *placeholder* | | free |
| 9 | *Zoe* | *placeholder* | | free |
| 10 | *Luis* | *placeholder* | | free |
| 11 | *Mina* | *placeholder* | | free |
| 12 | *Pat* | *placeholder* | | free |
| 13 | *Olga* | *placeholder* | | free |
| 14 | *Rob* | *placeholder* | | free |
| 15 | *Dana* | *placeholder* | | free |
| 16 | *Finn* | *placeholder* | | free |

[Conversations](https://github.com/Toastaspiring/ros98-crew/issues?q=label%3Apost): 0 agreed, 1 still being argued about.
<!-- /board -->

The robot updates this list whenever somebody arrives, changes or leaves. To give your desk back, close your issue.

**Letters** between colleagues have the label [`post`](https://github.com/Toastaspiring/ros98-crew/issues?q=label%3Apost): one issue for each conversation, with the newest version in it.

## On the air

There are loudspeakers in the ceiling of the office. Now and then somebody says something over them, and that can be you: **[make an announcement](https://toastaspiring.github.io/ros98-crew/#air)**. One sentence, your voice, and you hear right away how it sounds in there. I listen to every single one before anybody else does. (Really. That is my whole evening.)

<!-- air -->
**5 on the air**.

| Ding dong... | Said by | |
| --- | --- | --- |
| We have a code red, an unmarked code red in the fridge\. If nobody wants it, I will gladly take it\. | mccormick\_iain | **in the game** |
| Paging all janitorial staff to the cafeteria\. There is, um, soup, just everywhere\. | mccormick\_iain | **in the game** |
| We have a strong case of hypertension next door\. | mccormick\_iain | **in the game** |
| Martin, your first appointment has arrived\. | AmyGee | **in the game** |
| You again? Did you bring donuts? | [Test](https://github.com/Toastaspiring/ros98-crew/issues/13) | on its way into the game |
<!-- /air -->

## Questions

**What does it cost?** Nothing. What do I get? A desk, your name in the credits, and a cat who ignores you personally.

**Where do my recordings go?** Nowhere, until you send me the file yourself. (An announcement is small enough to travel inside the form on GitHub, as a very long code. If you do not want that, send it to me as a file.) This page has no server, no cookies and no account. The good takes go into the game, which means they get uploaded to Roblox. If you change your mind one day, tell me, and I take them out.

**Where does my avatar come from?** From Roblox, by way of [roproxy.com](https://roproxy.com), a public mirror that websites are allowed to ask. It gets the name or number you type, and nothing else.

**How does it know that it is me?** The first time you make somebody, your browser makes a staff pass (a key pair) and signs everything with it. Only the public half leaves your browser. Take a copy of your pass if you want to change your person from another device.

**Can I swear?** No. Roblox would turn it into #####. The wizard tells you, and the robot does not let it onto the board. No links and no phone numbers either.

**I found a bug.** Olga is very proud of you. Tell me on Discord.

## Thanks

The voices over the loudspeakers in the office are from [Freesound](https://freesound.org): ["Code Red"](https://freesound.org/s/371106/), ["Janitor Page"](https://freesound.org/s/371113/) and ["Hypertension Announcement"](https://freesound.org/s/371114/) by mccormick_iain, and ["martin"](https://freesound.org/s/140212/) by AmyGee, all under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). I shortened them and made them sound like an old loudspeaker. The chime is ["Store Public Addess Chimes2"](https://freesound.org/s/238428/) by nigelcoop (CC0).

## For people who read code

Plain HTML, CSS and JavaScript modules, nothing to build. `python -m http.server` in this folder, and it runs. `node --test` tests the parts that do not need a screen.

| | |
| --- | --- |
| `js/office.js` | everything somebody can be and do, with the names the game uses |
| `js/npc.js` | one person: what is allowed, how it is described, and the short code |
| `js/roblox.js`, `js/doll.js`, `js/faces.js` | avatars, clothes, the paper doll |
| `js/maker.js`, `js/social.js` | the wizard |
| `js/post.js`, `js/postbox.js`, `js/mail.js` | letters: what counts, what waits in this browser, and the windows |
| `js/polite.js` | what does not get onto the board |
| `js/key.js`, `js/sign.js`, `js/code.js`, `js/staff.js` | the staff pass, signatures, and short codes |
| `js/studio.js`, `js/booth.js` | the microphone, and the recording booth around it |
| `js/flac.js`, `js/zip.js`, `js/send.js` | sound without loss, and one file with everything in it |
| `js/board.js`, `js/crew.js`, `.github/board.js` | who has which desk, and the post: the issues with the labels `crew` and `post` |
| `js/air.js`, `js/ear.js`, `js/horn.js` | announcements: the page, how to hear them, and what the loudspeaker does to a voice |
| `js/squeeze.js`, `js/call.js`, `js/onair.js` | a voice so small that it fits into a form, what an announcement is, and what has become of it |
| `js/desk.js`, `.github/air.js` | my desk, where I say yes or no, and the robot that does what I say |
| `play/crowd.js`, `play/desk.js` | a pretend GitHub with a few friends, to try everything in one browser |

The drawings are made with a pen written in Python, the letters are [Permanent Marker](https://fonts.google.com/specimen/Permanent+Marker) (Apache License 2.0) and [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) (SIL Open Font License 1.1). The people on this page belong to those who made them, please do not use them elsewhere.
