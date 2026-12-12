// Post: Quiet to Confident — how a person who goes blank learns to hold a conversation.
BLOG.register({
  slug: 'speak-up',
  kicker: 'Soft skills for engineers · Part 1',
  title: 'Quiet to Confident: how to stop going blank and start holding your own',
  date: '18 Oct 2026',
  minutes: 35,
  tags: ['speaking', 'confidence', 'office', 'training plan'],
  summary: 'For the person who does not talk much, goes blank when asked to speak, and cannot defend themselves one-on-one or in a group. Why it happens, what to say in the moment, and a 12-week, 15-minutes-a-day training plan.',
  blocks: [
    { t: 'lead', html: "You know the moment. Someone turns to you and says “What do you think?” and your head is suddenly empty. You know things. You have thoughts. Ten minutes later, alone, the perfect answer arrives. In the room, nothing. This post is for you: the person who does not talk much, who cannot speak on a topic on demand, and who cannot hold their ground when someone pushes. None of that is a personality. All of it is trainable, and this post is the training." },

    { t: 'callout', kind: 'key', title: 'What you will get', html: "A clear explanation of <b>why</b> you go blank (it is not low intelligence and not low vocabulary). A set of <b>sentence shapes</b> that work even when you are scared. Exact <b>scripts for defending yourself</b> one-on-one and in meetings. And a <b>12-week plan</b> that takes 15 minutes a day, with drills you can run right here on this page." },

    // ---------- 1 ----------
    { t: 'h2', id: 'why-blank', text: 'Why you go blank (it is not what you think)' },
    { t: 'p', html: "Most quiet people believe one of two stories about themselves. Story one: “I am not smart or interesting enough, so I have nothing to say.” Story two: “My English is not good enough.” Both are wrong, and you can prove it: in writing, or with a close friend, or alone in the shower, you say plenty. The thoughts exist. The problem is <mark>access under pressure</mark>." },
    { t: 'p', html: "Here is what actually happens. When a question lands, your attention has two places it can go: the <b>topic</b>, or <b>yourself</b>. The anxious brain points it at yourself: <em>they are waiting, how do I sound, do not mess this up</em>. Psychologists call this self-focused attention, and it is the engine of the blank. Your working memory is small, roughly four things at a time. Fear takes three of those slots. There is simply no room left to build a sentence. You are not empty. You are full of the wrong thing." },
    { t: 'p', html: "Then it gets worse. The silence feels like a failure, so your brain writes a story: “I am just not a talker.” Next time, you avoid. Avoiding feels great for ten seconds and removes exactly the practice you needed. So the next question hits a colder brain. This is a loop, and loops can be cut. Click through it below." },
    { t: 'widget', id: 'blank-loop', title: '🔁 The blank loop', hint: 'click the stages' },
    { t: 'callout', kind: 'remember', html: "You do not go blank because you have nothing to say. You go blank because your attention is on yourself instead of the topic. Everything in this post is a way to move it back." },

    // ---------- 2 ----------
    { t: 'h2', id: 'which-problem', text: 'Find your real problem' },
    { t: 'p', html: "“I go blank” is one symptom with three possible causes, and each needs a different fix. Treating the wrong one is why generic advice (“just be confident!”) does nothing." },
    { t: 'ul', items: [
      "<b>Fear.</b> You have the thoughts but judgement blocks them. Your body reacts before your mouth does. Fix: exposure, on a schedule. More knowledge will not help you.",
      "<b>Retrieval.</b> You are fine in writing and slow in speech. The path from idea to sentence is not automatic yet. Fix: fixed sentence structures and daily speaking reps so the shapes become reflexes.",
      "<b>Material.</b> On many topics you honestly have no opinion, no story, nothing stored. You cannot retrieve what you never put in. Fix: a story bank and an opinion habit. This is the easiest one to fix and the most ignored.",
    ] },
    { t: 'p', html: "Rate yourself honestly. Nobody sees this but you." },
    { t: 'widget', id: 'diagnose', title: '🩺 Which cause is biggest for you?', hint: '9 questions · 1 minute' },
    { t: 'p', html: "Most people who describe themselves the way you did (“I do not talk much, I cannot speak on a topic, I cannot defend myself”) score high on fear <em>and</em> retrieval. That is good news: both respond fast to reps. If material is also high, start there, because it is the quickest win." },

    // ---------- 3 ----------
    { t: 'h2', id: 'mindset', text: 'Five beliefs to replace before you train' },
    { t: 'p', html: "Mindset alone will not fix you, but a few wrong beliefs make every drill harder. Swap these first." },
    { t: 'table', head: ['Old belief', 'Replace with', 'Why it matters'], rows: [
      ['I need to say something smart.', 'I need to say something <b>average</b>, on time.', 'Searching for “smart” is what takes the 45 seconds. Average answers said immediately beat brilliant answers said never.'],
      ['Silence means I failed.', 'Two seconds of silence feels like ten seconds to <b>me only</b>.', 'Listeners barely notice a short pause. They notice “um”. Pause with a calm face and it reads as thinking.'],
      ['A conversation is a test.', 'A conversation is a <b>ball game</b>. I just have to pass the ball back.', 'A question back (“What made you ask?”) is a complete, legitimate turn. You do not have to score every time.'],
      ['I am a quiet person.', 'I am a person who has not <b>trained</b> this yet.', '“Quiet” is an identity; identities do not change. “Untrained” is a state; states change with reps.'],
      ['If I defend myself I will sound aggressive.', 'Calm facts in a low voice are the <b>opposite</b> of aggressive.', 'Aggression is volume and blame. Defence is sequence: what happened, why, what next. You can be the calmest person in the room and still not give an inch.'],
    ] },
    { t: 'callout', kind: 'story', title: 'A small reframe that helps a lot', html: "Quiet is not a flaw. Many of the best engineers are quiet. The goal is not to become loud. The goal is that when it matters, when you are asked, blamed or interrupted, you can say three clear sentences. That is all. Three sentences, on demand, is the whole skill." },

    // ---------- 4 ----------
    { t: 'h2', id: 'structures', text: 'Structures that beat the blank' },
    { t: 'p', html: "A structure is a sentence shape you decide <em>before</em> the conversation. When fear eats your working memory, the shape is still there, because it needs almost no memory. This is the single most useful idea in this post. Learn three shapes and you will never be fully blank again." },
    { t: 'h3', text: 'Shape 1: Point · Reason · Example (P·R·E)' },
    { t: 'p', html: "Any opinion question. Any topic. Three sentences, then stop." },
    { t: 'dialogue', lines: [
      { who: 'Them', text: 'What do you think about working from home?' },
      { who: 'You', me: true, text: 'I think two or three days at home is the best mix.', note: 'Point. One line. Said immediately, even if you are not sure.' },
      { who: 'You', me: true, text: 'At home I get deep work done, but in the office problems get solved faster.', note: 'Reason. Starts with “because” in your head.' },
      { who: 'You', me: true, text: 'Last week I fixed a deploy issue in five minutes just by turning to a colleague.', note: 'Example. One concrete thing. Then stop talking. Stopping is a skill too.' },
    ] },
    { t: 'p', html: "Notice what P·R·E removes: the search for the perfect answer. The point can be mild (“I lean towards X”). The reason can be simple. The example can be small. What makes it sound confident is not the content; it is the <mark>order</mark> and the fact that it arrives without a long pause." },
    { t: 'h3', text: 'Shape 2: the time-buyer' },
    { t: 'p', html: "A time-buyer is a sentence you say while your brain loads. It sounds natural, it fills the silence, and it gives you three to five seconds. Native speakers use these constantly; you just never noticed." },
    { t: 'phrases', items: [
      { say: 'Good question. Let me think for a second.', when: 'Buys 3 seconds and makes the asker feel smart.' },
      { say: 'Two things come to mind.', when: 'Now you only need to find one. The second often appears while you say the first.' },
      { say: 'Let me start with the simple part.', when: 'Gives you permission to say something small first.' },
      { say: 'Honestly, I have not thought about it much, but my first reaction is…', when: 'Lowers the bar for your own answer. Very useful.' },
      { say: 'So, the way I see it…', when: 'A neutral runway. Say it slowly.' },
    ] },
    { t: 'h3', text: 'Shape 3: formulas for any topic' },
    { t: 'p', html: "When someone says “talk about X” and you have no opinion, borrow a formula. Each one turns an empty head into three slots to fill." },
    { t: 'table', head: ['Formula', 'Slots', 'Example: “Talk about AI at work”'], rows: [
      ['Past · Present · Future', 'How it was → how it is → where it goes', '“Two years ago nobody used it. Now I use it daily for scripts. In five years I think it will write most boilerplate.”'],
      ['Pros · Cons · My pick', 'One good thing → one bad thing → which side you lean to', '“It saves me hours. It also makes wrong code look right. On balance I use it, with tests.”'],
      ['What · So what · Now what', 'The fact → why it matters → what to do', '“Our deploys take 40 minutes. That is why nobody deploys on Friday. We should cache the build.”'],
      ['Me · Others · Question', 'Your experience → what others say → ask back', '“I like it. Some colleagues worry about jobs. What is your take?”'],
    ] },
    { t: 'p', html: "Practise it now. The timer below gives you a question and 45 seconds. Say the answer out loud first, then type it. The goal is not a good answer; the goal is an answer that exists before the timer ends." },
    { t: 'widget', id: 'answer-builder', title: '🧱 Answer builder: P·R·E in 45 seconds', hint: 'saves your answers on this device' },
    { t: 'widget', id: 'phrase-roulette', title: '🎰 Phrase roulette', hint: 'drill the airbag sentences' },

    // ---------- 5 ----------
    { t: 'h2', id: 'blank-protocol', text: 'The 10-second emergency protocol' },
    { t: 'p', html: "You will still go blank sometimes. Everyone does. The difference between a confident person and you is not that they never go blank. It is that they have a procedure for it, and you have panic. Here is the procedure. Learn it like a fire drill." },
    { t: 'ol', items: [
      "<b>Breathe out.</b> Not in. A slow exhale is the fastest way to tell your body the room is safe. Two seconds.",
      "<b>Say a time-buyer.</b> “Good question, let me think.” Your mouth is moving; the silence is broken; the clock stops.",
      "<b>Say one word about the topic.</b> Not a sentence. A word. “Kubernetes.” “Deadlines.” “Weekends.” Saying the word pulls your attention from yourself back to the topic, which is the whole problem.",
      "<b>Say what you know, not what you do not.</b> “I have not used it much, but what I do know is…” You always know something. Say that.",
      "<b>End with a question back.</b> “What made you ask?” “How do you see it?” The ball is now with them, and you get 20 seconds to recover.",
    ] },
    { t: 'dialogue', lines: [
      { who: 'Them', text: 'Himanshu, what is your view on moving everything to serverless?' },
      { who: 'You', me: true, text: '(exhale) Good question, let me think.', note: 'Step 1 and 2. Four seconds have passed and it looked normal.' },
      { who: 'You', me: true, text: 'Serverless… I have only used it for small jobs, so I do not have a strong view on moving everything.', note: 'Step 3 and 4: one word, then what you know.' },
      { who: 'You', me: true, text: 'What I did see is that cold starts hurt for anything a user waits on. Is the plan for background work or user-facing?', note: 'A small real fact, then the question back. You sound thoughtful, not blank.' },
    ] },
    { t: 'callout', kind: 'tip', title: 'Drill it when calm', html: "Read the five steps out loud ten times today. Tomorrow, cover them and say them from memory. A protocol you cannot recite when calm will not appear when scared." },

    // ---------- 6 ----------
    { t: 'h2', id: 'defend', text: 'How to defend yourself one-on-one' },
    { t: 'p', html: "“I cannot defend myself” usually means this: someone blames you, or disagrees with you, or interrupts you, and you search for the perfect counter-argument. You do not find it in time. You go quiet. Later, in the shower, you find it. The fix is not a better argument. The fix is a <mark>default response</mark> that works without any argument at all." },
    { t: 'h3', text: 'The default when you are blamed' },
    { t: 'p', html: "Facts, then reason, then action. Never silence, never attack." },
    { t: 'dialogue', lines: [
      { who: 'Manager', text: 'The outage last night was because of your change.' },
      { who: 'You', me: true, text: 'Let me explain what happened from my side.', note: 'This sentence is your anchor. It claims the floor politely. Memorise it.' },
      { who: 'You', me: true, text: 'My change went out at six. The outage started at nine, and the logs show the cache node ran out of memory.', note: 'Facts with times. No adjectives, no “always”, no “unfair”.' },
      { who: 'You', me: true, text: 'I will send the timeline today, and if my change contributed, I will say so.', note: 'Action, plus honesty. You are now the most reasonable person in the room.' },
    ] },
    { t: 'h3', text: 'The scripts' },
    { t: 'p', html: "Memorise these as fixed phrases. You are not going to invent them live; nobody does." },
    { t: 'phrases', items: [
      { say: 'I see it differently. Here is why.', when: 'Disagreeing. Low voice, no apology, then one reason.' },
      { say: 'That is fair on X, but I do not agree on Y.', when: 'Partial agreement. Shows you listened; keeps your point.' },
      { say: 'Just so I understand, are you saying…?', when: 'Clarify before you concede. Half the time their point was smaller than it sounded.' },
      { say: 'Let me finish this point, then I would like to hear yours.', when: 'When interrupted. Then finish in ONE sentence and hand over.' },
      { say: 'I do not have that in my head. I will confirm by three.', when: 'When you do not know. Bounded honesty beats confident guessing.' },
      { say: 'I want to think about that properly. Can I come back to you after lunch?', when: 'When you need time. A delayed answer is allowed. A panicked answer is not required.' },
      { say: 'That was me. Here is the context, and here is what I will do.', when: 'When you are criticised for something you did. Own it fast, explain without excuses, propose a fix.' },
    ] },
    { t: 'h3', text: 'Tone: slow, low, short' },
    { t: 'p', html: "When scared, people speed up, go higher in pitch, and keep talking. All three read as weakness. Do the opposite on purpose. Speak slower than feels natural. Drop your voice slightly. Say the sentence, then <b>stop</b>. A pause after a calm sentence is pressure on them, not on you." },
    { t: 'widget', id: 'pushback-drill', title: '🛡️ Pushback drill: pick the best response', hint: '6 real office scenarios' },
    { t: 'callout', kind: 'warn', title: 'What defending yourself is not', html: "It is not winning. It is not proving they are wrong. Some days their point is better; then “You are right, I will change it” is the strong move. Defence means your side is heard, stated calmly, on the record. If you did that and still lost the argument, you did not fail. You participated." },

    // ---------- 7 ----------
    { t: 'h2', id: 'groups', text: 'Group conversations and meetings' },
    { t: 'p', html: "Groups are harder than one-on-one for a specific reason: there is no natural turn for you. Nobody hands you the floor, so you wait for the perfect gap, which never comes, and 40 minutes later the meeting ends and you said nothing. Again." },
    { t: 'p', html: "Three mechanical fixes, no courage required:" },
    { t: 'ol', items: [
      "<b>Write one point before you join.</b> One sentence, on paper or in a note. A status, a risk, a question. Now you cannot be blank, because the sentence already exists outside your head.",
      "<b>Say something in the first five minutes.</b> Anything small: “Quick note, the staging deploy is green.” The first time you speak in a meeting costs ten units of effort. The second time costs one. People who stay silent for 25 minutes are paying the ten-unit price at the moment it is heaviest.",
      "<b>Use +1 and add.</b> “Plus one to what Sara said, and one more thing: …” You do not need an original idea. Extending someone else’s idea counts fully, and it is the easiest sentence in the English language to start.",
    ] },
    { t: 'widget', id: 'meeting-plan', title: '🗓️ The 30-minute meeting, planned', hint: 'click the markers · save your one point' },
    { t: 'h3', text: 'Social group conversations (lunch, after-work, the kitchen)' },
    { t: 'p', html: "Same problem, lighter stakes. Here you do not need points; you need <b>questions and reactions</b>. The quiet person’s mistake is believing they must contribute content. In social talk, the people who are liked most are usually the ones who ask and react, not the ones who tell." },
    { t: 'ul', items: [
      "<b>React out loud.</b> “No way.” “That is a good idea.” “Wait, really?” Reactions are turns. They keep you in the conversation with almost no effort.",
      "<b>Ask the follow-up.</b> Whatever someone said, ask one more question about it. “How long did that take?” “What did you do then?” People love it, and it costs nothing.",
      "<b>Bridge with “that reminds me”.</b> This is how you bring in one of your bank stories (section 8). “That reminds me, last weekend I…” You now talked for 30 seconds about something you prepared.",
      "<b>Leave on purpose, not by fading.</b> “I need to get back, but tell me how it ends tomorrow.” Leaving cleanly is a confident move. Fading out is what you do now.",
    ] },

    // ---------- 8 ----------
    { t: 'h2', id: 'material', text: 'Build material so you always have something to say' },
    { t: 'p', html: "People think good talkers improvise. Mostly, they repeat. They have five or six stories, ten opinions, and a handful of questions, and they recycle them for years. Nobody notices, because everyone else is thinking about themselves. You can do exactly the same, and you can do it on purpose." },
    { t: 'h3', text: 'The story bank' },
    { t: 'p', html: "Seven stories, three sentences each, written as you would say them. Read them aloud once a day for a week. After that, “Tell me about yourself”, “How was your weekend?” and “What are you working on?” are never blank again, because the answer is a memory, not a creation." },
    { t: 'widget', id: 'story-bank', title: '📚 Your story bank', hint: 'saved on this device' },
    { t: 'h3', text: 'The opinion notebook' },
    { t: 'p', html: "Every day, after anything you read, watch or hear, write one line: <em>What do I think about this, and why?</em> One line. “Remote work: good for focus, bad for juniors, because they learn by overhearing.” You are not writing an essay. You are stocking the shelf so that retrieval has something to find. In a month you have thirty opinions, which is more than most people in your meetings have." },
    { t: 'h3', text: 'The “three things from today” habit' },
    { t: 'p', html: "On your way home, name three things that happened today that you could tell someone. A bug, a joke, a thing you noticed. Say them out loud in the car or under your breath. This is the raw material for “How was your day?”, which is the most common conversation starter in the world and the one quiet people answer with “fine”." },
    { t: 'callout', kind: 'tip', title: 'You do not need to know about everything', html: "Football, politics, celebrities: optional. Depth in your own area plus a few stories plus good questions is enough for 95% of conversations. For the other 5%, “I do not follow that much, what is going on?” is a perfectly good sentence that invites them to talk, which they will enjoy." },

    // ---------- 9 ----------
    { t: 'h2', id: 'training', text: 'The training plan: 12 weeks, 15 minutes a day' },
    { t: 'p', html: "Everything above is knowledge. Knowledge does not change what your mouth does under pressure; reps do. This plan is built on one principle from exposure therapy, which is the best-tested method for this problem: <mark>do the scary thing, slightly scarier each week, often enough that it becomes boring.</mark> Fear does not die of courage. It dies of boredom." },
    { t: 'h3', text: 'The daily 15 minutes' },
    { t: 'table', head: ['Minutes', 'Drill', 'What it trains'], rows: [
      ['5', '<b>Talk for 60 seconds</b> on a random topic, recorded (timer below). Listen back once. Note one thing to fix. Do it a second time.', 'Retrieval. Keeps your mouth moving while your brain catches up. The most important drill in the plan.'],
      ['5', '<b>One P·R·E answer</b> out loud, to a random question (answer builder above).', 'Structure. Makes the three-sentence shape a reflex.'],
      ['5', '<b>One real rep</b> from the exposure ladder: a greeting, a question, a planned point in a meeting.', 'Fear. The only thing that reduces it.'],
    ] },
    { t: 'p', html: "Plus, in the background: read or listen to something in English for ten minutes a day (a podcast on your commute counts) and write one opinion line. That is the material supply." },
    { t: 'widget', id: 'topic-timer', title: '⏱️ Talk for 60 seconds', hint: 'random topic · mic counts your words' },
    { t: 'h3', text: 'The exposure ladder' },
    { t: 'p', html: "Fourteen rungs from “talk alone, recorded” to “give a 10-minute talk”. Start at the bottom. Repeat a rung until it is boring, then climb. Do not skip rungs to prove something; skipping is how people scare themselves back into avoidance." },
    { t: 'widget', id: 'ladder', title: '🪜 Exposure ladder', hint: 'click a rung when you have done it' },
    { t: 'h3', text: 'The 12 weeks' },
    { t: 'table', head: ['Weeks', 'Phase', 'Focus', 'You know it is working when'], rows: [
      ['1 to 4', '<b>Foundation</b> (mostly solo)', 'Daily 60-second talks. Fill the story bank. Learn the protocol and the scripts by heart. Rungs 1 to 5.', 'You can talk for a full minute without stopping. Greetings and stand-up updates feel normal.'],
      ['5 to 8', '<b>Low-stakes reps</b>', 'One planned point in every meeting. One real conversation a day (question plus follow-up). Rungs 6 to 10. Start disagreeing politely once a week.', 'You speak in the first five minutes of most meetings. Someone says “good point”.'],
      ['9 to 12', '<b>Real stakes</b>', 'Hold your position in a disagreement. Explain something technical to the team. One 5 to 10 minute talk. Rungs 11 to 14.', 'You get blamed or interrupted and respond with the script instead of silence. You notice it later and feel surprised.'],
    ] },
    { t: 'h3', text: 'Weekly extras' },
    { t: 'ul', items: [
      "<b>One debate with yourself</b> (10 min, Sunday). Pick a topic. Argue one side for two minutes, out loud. Then argue the other side. This builds the “I see it differently” muscle without any risk.",
      "<b>One longer conversation on purpose.</b> Lunch or coffee with one colleague. Your only job: ask three questions and tell one bank story.",
      "<b>One review of recordings.</b> Listen to Monday’s and Friday’s 60-second talks back to back. You will hear the difference before you feel it.",
    ] },
    { t: 'widget', id: 'plan-tracker', title: '📅 12-week tracker', hint: 'one click a day' },
    { t: 'callout', kind: 'warn', title: 'The rule that makes or breaks this', html: "Do the 15 minutes on the days you do not feel like it. Especially after a bad conversation. The day after you froze in a meeting is the most important training day of the week, because that is the day your brain is trying to write “I am just not a talker” into stone." },

    // ---------- 10 ----------
    { t: 'h2', id: 'measure', text: 'What progress looks like (measure reps, not feelings)' },
    { t: 'p', html: "Here is the trap. You do a scary rep, you feel bad for an hour, and you conclude it is not working. But feelings are the wrong gauge. Anxiety goes up for minutes after each rep and settles <em>lower than before</em>. If you quit inside that bump, you only ever see the bad part. Drag the slider and look at the shape." },
    { t: 'widget', id: 'progress-chart', title: '📉 Avoidance vs practice', hint: 'illustrative shape, not a prediction' },
    { t: 'p', html: "So count reps, not feelings. Days practised. Rungs climbed. Meetings where you said one thing. Those numbers only go up, and in week six you will look at them and realise the thing you called your personality was a count that used to be zero." },
    { t: 'h3', text: 'Honest expectations' },
    { t: 'ul', items: [
      "<b>You will still be a quiet person.</b> That is fine. The goal was never to talk a lot. The goal was to be able to talk when it counts.",
      "<b>Blank moments do not go to zero.</b> They become rare, shorter, and you have a protocol for them. That is what confident people actually have.",
      "<b>Week three feels like nothing is happening.</b> It is. Keep going. Most people quit in week three.",
      "<b>If anxiety is severe</b> (you avoid work, cannot eat before meetings, it affects sleep), a few sessions of cognitive behavioural therapy (CBT) with a professional is not a weakness; it is the same method as this post with a coach. It works well and fast.",
    ] },

    // ---------- 11 ----------
    { t: 'h2', id: 'tools', text: 'Tools and resources' },
    { t: 'table', head: ['Tool', 'Use it for', 'Note'], rows: [
      ['Voice recorder on your phone', 'The daily 60-second talk', 'Listen back once. Do not judge; note one fix.'],
      ['Toastmasters (there are clubs in Dubai, Abu Dhabi and online)', 'Rungs 12 to 14. Structured, friendly, weekly speaking practice', 'The “Table Topics” segment is exactly your problem: random topic, 1 to 2 minutes, no preparation.'],
      ['An AI assistant (e.g. Claude) as a sparring partner', 'Role-play: “Play my manager blaming me for an outage. Push back twice.”', 'Say your answers out loud, not typed. Ask it to grade tone, not grammar.'],
      ['Shadowing', 'Repeat a podcast sentence by sentence, out loud, copying rhythm', 'Improves fluency and the “slow, low, short” tone. 5 minutes a day.'],
      ['The English course on this site', 'Office phrases, connectors, interview answers', 'Pair it with this post: that gives you the words, this gives you the nerve.'],
      ['Books: <i>How to Win Friends and Influence People</i> (Carnegie), <i>Crucial Conversations</i> (Patterson et al.), <i>The Charisma Myth</i> (Cabane)', 'Carnegie for social talk, Crucial Conversations for defending yourself, Charisma Myth for presence', 'Read one chapter a week. Do not read instead of practising.'],
    ] },

    // ---------- 12 ----------
    { t: 'h2', id: 'cheatsheet', text: 'One-page cheat sheet' },
    { t: 'p', html: "Print this. Put it next to your monitor. Read it before every meeting for a month, until you do not need it." },
    { t: 'widget', id: 'cheatsheet', title: '📋 Cheat sheet', hint: 'printable', printable: true },
    { t: 'callout', kind: 'remember', html: "Three sentences, on time, in a low voice. That is the whole skill. Train it 15 minutes a day for 12 weeks and the person who goes blank will be someone you used to be." },
  ],
});
