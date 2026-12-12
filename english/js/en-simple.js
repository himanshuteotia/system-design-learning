// Simpler lesson English (B1): short "In simple English" intros — one idea per sentence, about 8–12 words,
// examples on their own line — plus a one-line Hindi summary. The original text stays as L.plainLong and is
// shown behind "📖 Read the longer explanation" on the lesson page. Batch 1: the 17 Office English lessons.
// Shape: { lessonId: { plain: [html], hi: 'Hindi summary' } }
(function (SD) {
  'use strict';
  const en = SD.en;
  const SIMPLE = {
    'office-connectors': {
      plain: [
        '<b>Connectors</b> are small words that join ideas. For example: <i>and, but, so, because, however</i>.',
        'Without connectors, your English sounds like a list:<br>“The tests failed. We delayed the release. The client was unhappy.”',
        'With connectors, it sounds like a clear story:<br>“The tests failed, <b>so</b> we delayed the release. <b>That’s why</b> the client was unhappy.”',
        'Every connector has a <b>job</b>. It can add, show a difference, give a reason or show a result.',
        'Each connector also has a <b>pattern</b> — where it goes in the sentence. Most mistakes are in the pattern. This lesson teaches the three main patterns.',
        'Some connectors are formal (<i>therefore</i>), some are informal (<i>plus</i>). In normal office emails, simple ones like <i>so</i> and <i>but</i> are the safest.',
      ],
      hi: 'Connectors (and, but, so, because) वाक्यों को जोड़ते हैं — इनके बिना आपकी बात टूटी-टूटी लगती है।',
    },
    'office-cause-result': {
      plain: [
        'At work, you often explain <b>why</b> something happened. You also explain <b>what happened next</b>.',
        '<b>Cause</b> words give the reason: <i>because, since, due to, because of</i>.<br>“The release is late <b>because</b> the tests failed.”',
        '<b>Result</b> words give what happened: <i>so, as a result, which is why</i>.<br>“The tests failed, <b>so</b> the release is late.”',
        'The big rule:<br><i>because</i> + subject + verb → “because <b>the server crashed</b>”<br><i>because of / due to</i> + noun → “due to <b>a server crash</b>”',
      ],
      hi: 'वजह बताने के लिए because / due to, और नतीजा बताने के लिए so / as a result। because के बाद पूरा वाक्य, due to के बाद सिर्फ़ noun।',
    },
    'office-contrast': {
      plain: [
        'Contrast words show a <b>difference</b> or a <b>surprise</b>.<br>“The design is great, <b>but</b> it’s late.”',
        'At work, they also make criticism softer. Say the good thing first. Then add the problem with <i>but</i> or <i>however</i>.',
        'Learn these four:<br><i>but</i> — in the middle of one sentence<br><i>however</i> — starts a new sentence<br><i>although</i> + subject + verb<br><i>despite</i> + noun or -ing',
        'In speaking, <i>that said</i> sounds very natural.<br>“It’s expensive. <b>That said</b>, it saves a lot of time.”',
      ],
      hi: 'फ़र्क़ या उल्टी बात बताने के लिए but / however / although / despite। पहले अच्छी बात, फिर समस्या — इससे बात नरम लगती है।',
    },
    'office-add-example': {
      plain: [
        '<b>Adding</b> words give one more point: <i>and, also, too, in addition, plus</i>.',
        '<b>Example</b> words make an idea clear: <i>for example, such as, like</i>.<br>“We use cloud tools, <b>such as</b> Azure and AWS.”',
        '<b>Clarifying</b> words say it again more simply: <i>in other words, I mean</i>.',
        'Watch the position:<br><i>also</i> goes before the main verb: “I’ve <b>also</b> added the tests.”<br><i>too</i> goes at the end: “I added the tests <b>too</b>.”<br><i>In addition,</i> starts a sentence.',
        '<i>On top of that</i> often adds a second problem:<br>“The server crashed. <b>On top of that</b>, the backup failed.”',
      ],
      hi: 'एक और बात जोड़ने के लिए also / in addition, उदाहरण के लिए for example / such as, और साफ़ करने के लिए in other words।',
    },
    'office-time-condition': {
      plain: [
        'Work plans depend on other things. These words show <b>when</b> or <b>if</b> something happens:<br>“<b>Once</b> you approve it, we’ll start.”<br>“We can’t deploy <b>until</b> QA says yes.”',
        'The big rule: after <i>if, once, when, until, before, as soon as</i>, use the <b>present</b> tense for the future.',
        '✅ “Once you <b>approve</b> it…”<br>❌ “Once you <b>will approve</b> it…”',
        'Purpose words say <b>why</b> you do something:<br><i>to</i> + verb: “I called <b>to</b> check the date.”<br><i>so that</i> + sentence: “I’ll send it today <b>so that</b> you can review it.”',
      ],
      hi: 'if / once / when / until के बाद भविष्य के लिए भी present tense — “will” नहीं। मक़सद बताने के लिए to / so that।',
    },
    'office-spoken-markers': {
      plain: [
        'In meetings, people use small words to guide the talk.',
        '<i>Actually</i> — to correct something<br><i>To be honest</i> — to give an honest opinion<br><i>Building on what Sam said</i> — to add to an idea<br><i>Coming back to…</i> — to return to a topic',
        'These words make you sound fluent and polite. Without them, you can sound sudden or rude.',
        'Two warnings:<br><i>actually</i> does NOT mean “now”. For “now”, say <i>currently</i>.<br>Don’t say <i>basically</i> or <i>you know</i> in every sentence.',
      ],
      hi: 'मीटिंग में Actually, To be honest, Coming back to… जैसे शब्द बातचीत को दिशा देते हैं। “Actually” का मतलब “अभी” नहीं है।',
    },
    'office-vocab-meetings': {
      plain: [
        'Office days have many meetings:<br>a short <b>stand-up</b> every morning<br>a <b>one-to-one</b> with your manager<br>a <b>kick-off</b> to start a project',
        '<b>Before</b> a meeting, you send an invite with an <b>agenda</b> (the list of topics).',
        '<b>During</b> the meeting, someone <b>takes the minutes</b> (notes). If a topic is too long, you <b>park</b> it for later.',
        '<b>At the end</b>, you <b>wrap up</b> and agree on <b>action items</b> — who does what.',
        'Learn these as groups of words: “take the minutes”, “wrap up the meeting”. That’s how people really use them.',
      ],
      hi: 'मीटिंग के शब्द: agenda (विषयों की सूची), minutes (नोट्स), action items (मीटिंग के बाद के काम), wrap up (ख़त्म करना)।',
    },
    'office-vocab-projects': {
      plain: [
        'Every task has a <b>status</b>:<br><b>on track</b> — going well<br><b>behind schedule</b> — late<br><b>on hold</b> — stopped for now<br><b>pending</b> — waiting for something',
        'A <b>blocker</b> is anything that stops your work.',
        'A project has a <b>scope</b> (what is included), a <b>timeline</b> (dates) and a <b>budget</b> (money).',
        'Work waits in the <b>backlog</b> as <b>tickets</b>. The team does it in <b>sprints</b> (often two weeks).',
        'Before release, you need <b>sign-off</b> — final approval.',
      ],
      hi: 'प्रोजेक्ट के शब्द: blocker (रुकावट), scope (क्या शामिल है), backlog (बचे काम), sign-off (आख़िरी मंज़ूरी)।',
    },
    'office-vocab-email-chat': {
      plain: [
        'Office messages use many fixed phrases.',
        'In email:<br>“<b>As discussed</b>, …” · “<b>I’ve attached</b> the report.” · “<b>I’ll keep you posted.</b>” · “Let me check and <b>get back to you</b>.”',
        'In chat:<br>“<b>Ping me</b> when you’re free.” · “Just a <b>heads-up</b>: …” · “<b>FYI</b>, …”',
        'Actions: you <b>cc</b> someone (send a copy), <b>forward</b> an email, <b>chase</b> someone for an answer.',
        'Short is not rude. “Thanks — on it!” is fine in chat. In email, add a greeting and a closing line.',
      ],
      hi: 'ईमेल और चैट के तय वाक्य: As discussed, I’ve attached, I’ll keep you posted, heads-up (पहले से सूचना)।',
    },
    'office-vocab-people-hr': {
      plain: [
        'You <b>report to</b> your <b>manager</b>. People who report to you are your <b>direct reports</b>.',
        'A <b>team lead</b> guides the daily work. A <b>point of contact</b> is the person you speak to about something.',
        'Time off:<br><b>annual leave</b> — holiday<br><b>sick leave</b> — when you are ill<br><b>call in sick</b> — tell work you are ill today',
        'Job and pay:<br><b>probation</b> — the trial period in a new job<br><b>notice period</b> — time you work after you resign<br><b>pay rise</b> — more salary<br><b>perks</b> — extra benefits',
      ],
      hi: 'लोग और HR: report to (के नीचे काम करना), annual leave (छुट्टी), notice period (इस्तीफ़े के बाद का समय), pay rise (तनख़्वाह बढ़ना)।',
    },
    'office-verbs': {
      plain: [
        'A few verbs do most of the work in an office.',
        '<b>Changing time:</b><br><i>push back / postpone</i> — make it later<br><i>bring forward</i> — make it earlier (not “prepone”)<br><i>call off</i> — cancel',
        '<b>Moving work:</b><br><i>assign</i> — give someone a task<br><i>hand over</i> — give your work to someone<br><i>take over</i> — start doing someone’s work<br><i>fill in for</i> — do it while they are away',
        '<b>Talking:</b><br><i>flag</i> — point out a problem<br><i>run it by</i> someone — ask their opinion<br><i>chase</i> — remind someone<br><i>circle back</i> — talk about it again later',
      ],
      hi: 'ऑफ़िस की ज़रूरी क्रियाएँ: push back (बाद में करना), bring forward (पहले करना), hand over (काम सौंपना), flag (समस्या बताना)।',
    },
    'office-updates': {
      plain: [
        'A status update answers three questions:<br>1. What did I do?<br>2. What will I do next?<br>3. Is anything stopping me?',
        'Managers like updates that are <b>short</b>, <b>clear</b> and <b>honest</b>.',
        'Connectors make it flow:<br>“<b>Yesterday</b>, I fixed the login bug. <b>Today</b>, I’m going to test it. <b>However</b>, I’m blocked on access, <b>so</b> could someone help?”',
        'For bad news, add the reason and the plan:<br>“…<b>because</b>… <b>In the meantime</b>, …”',
        'Match the channel: speak in the stand-up, use bullets in Slack, short paragraphs in email.',
      ],
      hi: 'स्टेटस अपडेट = क्या किया, आगे क्या करेंगे, कहाँ अटके। छोटा, साफ़ और ईमानदार।',
    },
    'office-day': {
      plain: [
        'This lesson follows one working day of Priya.',
        'Read and listen to each conversation.',
        'Notice two things:<br>the <b>connectors</b> — <i>so, because, however, once…</i><br>the <b>office words</b> — <i>stand-up, blocker, heads-up, sign-off…</i>',
        'Then practise. Each question is a real moment from Priya’s day.',
      ],
      hi: 'Priya के ऑफ़िस के एक दिन के ज़रिए — अब तक के connectors और ऑफ़िस शब्दों का अभ्यास।',
    },
    'office-requests': {
      plain: [
        'At work, you ask for things all day: a file, a review, a day off.',
        'Your words decide how people feel. They help happily — or they feel ordered around.',
        'A good request has four parts:<br>1. a polite start: <i>Could you…? / Would you mind…?</i><br>2. the exact thing you need<br>3. a reason: <i>because… / so that…</i><br>4. a time: <i>by Thursday</i>',
        'For a big favour, add: “I know you’re busy, but…”.',
        'When you ask a senior person for help, say what you already tried. It saves their time.',
      ],
      hi: 'अच्छी रिक्वेस्ट = विनम्र शुरुआत (Could you…?) + क्या चाहिए + वजह + कब तक।',
    },
    'office-pushback': {
      plain: [
        'Saying “yes” to everything feels polite. But it causes missed deadlines and stress.',
        'You can say no politely. Use three steps:<br>1. <b>thank</b> them<br>2. give the <b>reason</b><br>3. offer <b>another option</b>',
        '“Thanks for thinking of me. Unfortunately, I’m busy until Friday. <b>That said</b>, I could help next week.”',
        'To push back on a deadline, don’t just say “impossible”. Give an estimate. Offer a smaller version.',
        'To disagree in a meeting, disagree with the idea, not the person:<br>“I see it a bit differently.” · “Have we thought about…?”',
      ],
      hi: 'विनम्रता से “ना” कहने के तीन क़दम: धन्यवाद → वजह → दूसरा विकल्प। असहमति विचार से, व्यक्ति से नहीं।',
    },
    'office-problems': {
      plain: [
        'When something goes wrong, people remember <b>how</b> you talked about it.',
        'Follow these steps:<br>1. say what happened<br>2. say sorry (if it was your side)<br>3. explain why<br>4. say how you fix it<br>5. say how you stop it next time',
        'With an unhappy client, show you understand: “I’m sorry to hear that. I understand how frustrating that is.” Never blame.',
        'In an incident, always say <b>when</b> the next update will come.',
      ],
      hi: 'समस्या होने पर: क्या हुआ → माफ़ी → वजह → समाधान → आगे कैसे रोकेंगे। अगला अपडेट कब मिलेगा, यह ज़रूर बताएँ।',
    },
    'office-professional': {
      plain: [
        'Some messages are correct but sound wrong at work.',
        '<b>Too direct:</b> “Send me the report.” · “Why isn’t this done?”<br><b>Too old-fashioned:</b> “Kindly do the needful and revert.”',
        'Good office English is in the middle:<br>a polite question — <i>Could you…?</i><br>a reason — <i>because… / so that…</i><br>a time — <i>by Friday</i>',
        '“Could you send me the report by Friday? I need it for the client meeting.”',
        'Check your own messages with the 🩺 <b>Checker</b>. Start from a good model in ✉️ <b>Templates</b>.',
      ],
      hi: 'ऑफ़िस की अच्छी अंग्रेज़ी न ज़्यादा सीधी (Send me…), न पुरानी (Kindly do the needful) — Could you… + वजह + समय।',
    },

    // ---------------- batch 2: the hardest grammar intros (they already have a Hindi Remember line) ----------------
    'core-prep-place': {
      plain: [
        'For places, use three small words: <b>in</b>, <b>on</b>, <b>at</b>.',
        '<b>in</b> = inside a space or a big area<br><i>in the room · in the office · in Dubai</i>',
        '<b>on</b> = on a surface or a line<br><i>on the desk · on the wall · on the third floor</i>',
        '<b>at</b> = at a point, or a place where something happens<br><i>at the door · at the bus stop · at work</i>',
        'Transport:<br><b>in</b> a car or a taxi (small — you sit inside)<br><b>on</b> a bus, a train or a plane (big — you can walk inside)',
        'Movement:<br><b>to</b> = direction: “I’m going <b>to</b> the office.”<br><b>into</b> = from outside to inside: “Come <b>into</b> the room.”',
        '<i>arrive</i> is special:<br><b>arrive in</b> a city or country · <b>arrive at</b> a building<br>Never “arrive to”.',
      ],
    },
    'core-prep-time': {
      plain: [
        'For time, use three small words: <b>in</b>, <b>on</b>, <b>at</b>. Think of a pyramid: big → small.',
        '<b>in</b> = long periods<br><i>in 2020 · in July · in the morning</i>',
        '<b>on</b> = days and dates<br><i>on Monday · on 5 May · on Monday morning</i>',
        '<b>at</b> = exact times<br><i>at 5 p.m. · at noon · at night</i>',
        'No preposition with <i>this, next, last, every</i>:<br>✅ “See you <b>next week</b>.” ❌ “See you on next week.”',
        'More time words:<br><b>for</b> + how long: <i>for two hours</i><br><b>since</b> + start: <i>since Monday</i><br><b>by</b> = not later than: <i>by Friday</i><br><b>until</b> = up to then: <i>until Friday</i><br><b>ago</b> = back from now: <i>two days ago</i>',
      ],
    },
    'fix-tenses': {
      plain: [
        'Every language shows time in its own way. So tense mistakes are very normal.',
        'In English, ask one question: <b>Is it finished, or still connected to now?</b>',
        '<b>Still true now</b> → present perfect.<br>✅ “I <b>have worked</b> here since 2019.”<br>❌ “I am working here since 2019.”',
        '<b>Finished time</b> (yesterday, last week, ago) → past simple.<br>✅ “I <b>saw</b> him yesterday.”<br>❌ “I have seen him yesterday.”',
        'After <i>when, after, as soon as, if</i>, use the present for the future.<br>✅ “When I <b>arrive</b>, I’ll call you.”',
        'Some verbs never take -ing: <i>know, understand, want, need</i>.<br>✅ “I <b>know</b>.” ❌ “I am knowing.”',
      ],
    },
    'en-auxiliaries': {
      plain: [
        'English has small <b>helper verbs</b>: <b>do</b>, <b>be</b> and <b>have</b>.',
        'The helper does the grammar. The main verb gives the meaning.',
        '<b>Question:</b> move the helper before the subject.<br>“She <b>is</b> working.” → “<b>Is</b> she working?”',
        '<b>Negative:</b> put <i>not</i> after the helper.<br>“She <b>isn’t</b> working.”',
        '<b>No helper?</b> Add <i>do / does / did</i>.<br>“You work.” → “<b>Do</b> you work?” · “I <b>didn’t</b> go.”',
        'All tenses are a helper + a verb form:<br><b>be + -ing</b> → continuous: <i>is working</i><br><b>have + past participle</b> → perfect: <i>has worked</i><br><b>be + past participle</b> → passive: <i>was fixed</i>',
      ],
    },
    'tense-overview': {
      plain: [
        'English has <b>3 times</b>: past, present, future.',
        'It has <b>4 ways to see an action</b>:<br><b>simple</b> — a whole fact<br><b>continuous</b> — in progress<br><b>perfect</b> — done before a later moment<br><b>perfect continuous</b> — lasting up to a later moment',
        '3 × 4 = 12 tenses. Don’t learn 12 things. Learn the 3 times and the 4 ways, then combine them.',
        'Good news: at work, you mostly need six forms.<br><i>present simple · present continuous · present perfect · past simple · will · going to</i>',
      ],
    },
    'tense-past-perf': {
      plain: [
        'The past perfect is <b>had + past participle</b>.',
        'It is the “past of the past”. Use it for the <b>earlier</b> of two past actions.<br>“When I arrived, the meeting <b>had started</b>.”<br>(First the meeting started. Then I arrived.)',
        'If the order is already clear, the past simple is fine.<br>“I arrived <b>after</b> the meeting started.”',
        '<b>had been + -ing</b> shows how long, before a past moment.<br>“I <b>had been waiting</b> for an hour when he called.”',
      ],
    },
    'speak-interview': {
      plain: [
        'Interviews feel scary. But most questions are easy to predict:<br><i>Tell me about yourself. · Why this job? · What are your strengths?</i>',
        'So you can prepare your answers before the interview.',
        'For “Tell me about a time when…”, use <b>STAR</b>:<br><b>S</b>ituation — the background<br><b>T</b>ask — your goal<br><b>A</b>ction — what <b>you</b> did (say “I”, not only “we”)<br><b>R</b>esult — what happened, with a number if you can',
        'Tell the story in the <b>past simple</b>. Keep it to about two minutes.',
        'At the end, always ask two or three questions of your own.',
      ],
      hi: 'इंटरव्यू के सवाल पहले से अंदाज़ा लगाए जा सकते हैं — जवाब तैयार रखो। “Tell me about a time…” के लिए STAR: स्थिति → काम → आपने क्या किया → नतीजा।',
    },
    'tense-reported': {
      plain: [
        'Reported speech tells someone what another person said.<br>“I’m tired.” → She said she <b>was</b> tired.',
        'After <i>said, told, asked</i>, the tense usually goes <b>one step back</b>:<br><i>am / is</i> → <i>was</i> · <i>will</i> → <i>would</i> · <i>can</i> → <i>could</i>',
        'Time words change too: <i>tomorrow</i> → <i>the next day</i>.',
        'If it is <b>still true</b>, you can keep the tense.<br>“He said the office <b>is</b> closed on Fridays.”',
        '<b>say</b> something · <b>tell</b> someone something<br>✅ “She <b>told me</b> that…” ❌ “She told that…”',
      ],
    },

    // ---------------- batch 3: grammar foundations ----------------
    'core-be-have': {
      plain: [
        '<b>be</b> is the most common verb in English. It says what someone or something <b>is</b>: name, age, job, feeling, place.',
        'Present: <b>I am</b> · <b>he / she / it is</b> · <b>you / we / they are</b><br>Past: <b>I / he / she / it was</b> · <b>you / we / they were</b>',
        'Question: swap the order. “<b>Are</b> you ready?”<br>Negative: add <i>not</i>. “I’m <b>not</b> ready.”<br>Never use <i>do</i> with <i>be</i>.',
        '<b>have</b> = what you own, your family, an illness.<br><i>I have a laptop. · She has two brothers. · I have a cold.</i>',
        '<b>have</b> is also used for many daily actions:<br><i>have lunch · have a meeting · have a break</i>',
      ],
    },
    'core-pres-simple': {
      plain: [
        'Use the present simple for things that are <b>usually true</b>: habits, routines, facts, timetables.<br><i>I drink coffee. · The train leaves at 7:15.</i>',
        'The form is easy: just the verb.<br>But with <b>he, she, it</b> → add <b>-s</b>: <i>I work → she work<b>s</b></i>',
        'This small -s is the most common mistake in English. Even good speakers forget it!',
        'Questions and negatives use <b>do / does</b>:<br><i>Do you work here? · She doesn’t drink coffee.</i>',
        'With <i>does</i>, the -s moves to <i>does</i>. The main verb has no -s.<br>✅ “Does she <b>work</b>?” ❌ “Does she works?”',
      ],
    },
    'core-pres-cont': {
      plain: [
        'The present continuous is <b>am / is / are + -ing</b>.',
        'Use it for actions happening <b>now</b>, or for a short time.<br><i>I’m talking to a client. · She’s working from home this week.</i>',
        'Compare:<br><i>He <b>works</b> in sales.</i> (his job — always)<br><i>He’s <b>working</b> on the report.</i> (right now)',
        'Some verbs are <b>states</b>, not actions: <i>know, want, like, need, understand, believe</i>.',
        'They don’t take -ing, even now.<br>✅ “I <b>know</b>.” ❌ “I’m knowing.”',
      ],
    },
    'core-questions': {
      plain: [
        'Most questions have one pattern:<br><b>question word + helper + subject + verb</b><br><i>Where <b>do</b> you work? · What <b>is</b> she doing?</i>',
        'The helper (do, is, have, can, will…) jumps <b>before</b> the subject.',
        'Negatives: helper + <i>not</i>.<br><i>I don’t know. · She isn’t here. · We haven’t started.</i>',
        'No helper? Use <b>do / does / did</b>.',
        'Two special cases:<br>1. “<b>Who</b> called you?” — <i>who</i> is the subject, so no <i>do</i>.<br>2. Polite questions keep the normal order: “Could you tell me where the station <b>is</b>?”',
      ],
    },
    'core-articles': {
      plain: [
        'Before a noun, you have three choices: <b>a / an</b>, <b>the</b>, or <b>nothing</b>.',
        '<b>a / an</b> = one, not a specific one.<br><b>the</b> = the specific one we both know.<br><b>nothing</b> = things in general.',
        '<b>a</b> or <b>an</b>? Listen to the first <b>sound</b>, not the letter.<br><i>an email · an hour · an MBA</i><br><i>a user · a university · a one-day course</i>',
        'First time: <b>a</b>. After that: <b>the</b>.<br>“I got <b>an</b> email. <b>The</b> email was from HR.”',
        'In general: no article.<br>“I love <b>music</b>.” · “<b>Meetings</b> take a lot of time.”',
      ],
    },
    'core-nouns': {
      plain: [
        '<b>Countable</b> nouns can be counted: <i>one bug, two bugs</i>.',
        '<b>Uncountable</b> nouns are a mass or an idea: <i>water, information, advice, software</i>.',
        'Uncountable nouns have no plural. They take a singular verb.<br>“The information <b>is</b> correct.”',
        'The small words change:<br>countable → <i>a, many, a few</i><br>uncountable → <i>much, a little</i><br>both → <i>some, any, a lot of</i>',
        'Careful! These are uncountable in English: <i>advice, information, news, feedback, equipment, software, traffic</i>.',
        'To count them, use a unit: <i>a piece of advice · a piece of information</i>',
      ],
    },
    'core-pronouns': {
      plain: [
        'Pronouns replace nouns, so we don’t repeat them.<br>“Anna is late. <b>She</b> missed the bus.”',
        'Before the verb: <b>I, he, she, we, they</b>.<br>After the verb: <b>me, him, her, us, them</b>.<br>“<b>She</b> called <b>me</b>.”',
        'Ownership:<br>before a noun → <b>my</b> laptop<br>alone → it’s <b>mine</b><br>for people → <b>Tom’s</b> desk',
        '<b>myself, yourself</b>… = the same person does and receives.<br>“I hurt <b>myself</b>.”',
      ],
    },
    'core-adj-adv': {
      plain: [
        '<b>Adjectives</b> describe nouns: <i>a <b>quick</b> reply</i>.<br><b>Adverbs</b> describe verbs — how: <i>She replied <b>quickly</b>.</i>',
        'Most adverbs = adjective + <b>-ly</b>.',
        'Special ones:<br><b>good → well</b><br><i>fast, hard, late, early</i> don’t change.',
        'After <i>be, look, feel, sound, seem</i> → adjective.<br>“You <b>look tired</b>.” · “That <b>sounds great</b>.”',
        '<b>-ed</b> = how a person feels. <b>-ing</b> = the thing that causes it.<br>“I’m <b>bored</b> because the meeting is <b>boring</b>.”',
      ],
    },
    'core-comparatives': {
      plain: [
        'To compare two things: comparative + <b>than</b>.<br><i>faster than · more reliable than</i>',
        'Number one in a group: superlative.<br><i>the fastest · the most reliable</i>',
        'Short words → <b>-er / -est</b>: <i>fast → faster → the fastest</i><br>Long words → <b>more / most</b>: <i>reliable → more reliable</i><br>Ending in -y → <b>-ier / -iest</b>: <i>easy → easier</i>',
        'Irregular:<br><b>good → better → best</b><br><b>bad → worse → worst</b>',
        'The same: <b>as … as</b>. “It’s <b>as fast as</b> the old one.”',
        'Never use both: ❌ “more better” ✅ “better”',
      ],
    },
    'core-frequency': {
      plain: [
        'These words say <b>how often</b>:<br><i>always (100%) · usually · often · sometimes · rarely · never (0%)</i>',
        'Position:<br><b>before</b> the main verb: “I <b>usually</b> take the bus.”<br><b>after</b> <i>be</i>: “I’m <b>usually</b> on time.”',
        'Exact frequency goes at the end:<br><i>once a week · twice a month · every day</i>',
        'To ask: “<b>How often</b> do you…?”',
      ],
    },
    'core-there-is': {
      plain: [
        'Use <b>there is / there are</b> to say something <b>exists</b> — often for new information.<br><i>There’s a problem with the login page.</i>',
        '<b>is</b> or <b>are</b>? Look at the next noun.<br><i>There <b>is</b> a bug. · There <b>are</b> three bugs.</i>',
        'Past: <b>there was / there were</b>.',
        '<b>there</b> = something new.<br><b>it</b> = something we already know, or weather / time.<br>“<b>There’s</b> a café near here. <b>It’s</b> very good.”',
      ],
    },

    // ---------------- batch 4: tenses ----------------
    'tense-past-simple': {
      plain: [
        'Use the past simple for a <b>finished action</b> at a <b>finished time</b>.<br><i>yesterday · last week · in 2019 · two days ago</i>',
        'Regular verbs add <b>-ed</b>: <i>work → worked</i>.<br>Many common verbs are irregular: <i>go → went · have → had</i>.',
        'Good news: about 30 irregular verbs cover most of what you say.',
        'Questions and negatives use <b>did</b> + the base verb:<br><i>Did you go? · I didn’t go.</i>',
        '<i>did</i> already shows the past. So the main verb goes back to the base form.<br>✅ “I didn’t <b>go</b>.” ❌ “I didn’t went.”',
      ],
    },
    'tense-past-cont': {
      plain: [
        'The past continuous is <b>was / were + -ing</b>.',
        'It shows an action <b>in progress</b> at a moment in the past.',
        'Use it for the background of a story. A short action can interrupt it (past simple):<br>“I <b>was cooking</b> when the phone <b>rang</b>.”',
        'It also makes requests softer:<br>“I <b>was wondering</b> if you could help me.” (more polite than “Can you help me?”)',
      ],
    },
    'tense-pres-perf': {
      plain: [
        'The present perfect is <b>have / has + past participle</b>.',
        'It connects the <b>past to now</b>. The exact time is not important.<br><i>We’ve fixed the bug. · I’ve worked here since 2019.</i>',
        'The past simple is for a <b>finished time</b>.<br>If you say <b>when</b> (yesterday, last week, ago), use the past simple.<br><i>I went to Japan in 2018.</i>',
        'A common pattern: news first (present perfect), then details (past simple).<br>“I’ve lost my laptop! I <b>left</b> it on the train this morning.”',
      ],
    },
    'tense-pres-perf-cont': {
      plain: [
        'This tense is <b>have / has been + -ing</b>.',
        'Use it for an activity that started in the past and is still going. It answers <b>how long?</b><br>“I’ve <b>been working</b> here for three years.”',
        'It can also explain something you can see now:<br>“Sorry, I’m out of breath. I’ve <b>been running</b>.”',
        'Compare:<br><i>I’ve <b>written</b> three emails.</i> → the result, how many<br><i>I’ve <b>been writing</b> emails all morning.</i> → the activity, how long',
      ],
    },
    'tense-future': {
      plain: [
        'English has no single future tense. It has several <b>future forms</b>.',
        '<b>will</b> → a decision now, a promise, an offer.<br>“I’ll send it now.”',
        '<b>going to</b> → a plan you made before.<br>“I’m going to fix it tomorrow.”',
        '<b>present continuous</b> → an arrangement in the calendar.<br>“I’m meeting the client at 3.”',
        '<b>present simple</b> → timetables.<br>“The train leaves at 7.”',
      ],
    },
    'tense-modals-ability': {
      plain: [
        'Modals are <i>can, could, may, might, will, would, should, must</i>.',
        'They never change: no -s, no -ed.<br>After them, use the base verb, without <i>to</i>.<br>✅ “She <b>can swim</b>.” ❌ “She can to swim.”',
        '<b>can</b> = ability now<br><b>could</b> = ability in the past<br><b>be able to</b> = ability in other tenses: “I’ll <b>be able to</b> help tomorrow.”',
        'Requests: longer forms sound more polite.<br><i>Can I…? → Could I…? → May I…? → Would you mind if I…?</i>',
      ],
    },
    'tense-modals-deduction': {
      plain: [
        'Modals also show <b>how sure</b> you are:<br><b>must</b> = I’m almost sure it’s true<br><b>might / may / could</b> = maybe<br><b>can’t</b> = I’m almost sure it’s not true',
        '“She isn’t answering. She <b>must be</b> in a meeting.”',
        'For the past: modal + <b>have + past participle</b>.<br><i>must have left · might have forgotten</i>',
        'Obligation and advice:<br><b>must / have to</b> = necessary<br><b>should</b> = a good idea<br><b>don’t have to</b> = not necessary',
        'Careful! <b>mustn’t</b> = don’t do it. It is not the same as <i>don’t have to</i>.',
      ],
    },
    'tense-conditionals': {
      plain: [
        'Conditionals are <b>if</b> sentences. They have two parts: the condition and the result.',
        '<b>Zero</b> — always true:<br>“If you heat water, it boils.”',
        '<b>First</b> — real future:<br>“If it rains, we’ll stay in.”',
        '<b>Second</b> — unreal or unlikely:<br>“If I had more time, I would learn Spanish.”',
        '<b>Third</b> — unreal past, often a regret:<br>“If I had left earlier, I would have caught the train.”',
        'Never put <i>will</i> or <i>would</i> in the <i>if</i> part.',
      ],
    },
    'tense-passive': {
      plain: [
        '<b>Active</b>: the subject does the action.<br>“The team <b>released</b> the update.”',
        '<b>Passive</b>: the subject receives the action.<br>“The update <b>was released</b>.”',
        'Form: <b>be + past participle</b>. Only <i>be</i> changes:<br><i>is released · was released · has been released · will be released</i>',
        'Use it when the doer is unknown or not important. It is common in technical writing and incident reports.',
      ],
    },
    'tense-gerund-inf': {
      plain: [
        'When a verb follows another verb, the second one is <b>-ing</b> or <b>to + verb</b>.',
        'It depends on the first verb. So learn them in pairs:<br><i>enjoy working · want to work</i>',
        'Plans and wishes often take <b>to</b>: <i>want, plan, decide, hope</i>.<br>Experience and finishing often take <b>-ing</b>: <i>enjoy, finish, avoid, mind</i>.',
        'After a preposition, always <b>-ing</b>:<br><i>interested in learning · before leaving</i>',
        'This includes “look forward <b>to</b>”:<br>✅ “I look forward to <b>hearing</b> from you.”',
      ],
    },
    'tense-relative': {
      plain: [
        'Relative clauses join two short sentences:<br>“I have a colleague. She speaks five languages.”<br>→ “I have a colleague <b>who</b> speaks five languages.”',
        '<b>who</b> → people<br><b>which</b> → things<br><b>that</b> → people or things<br><b>whose</b> → owner<br><b>where</b> → places',
        'No commas → it tells you <b>which one</b>.<br>With commas → <b>extra</b> information. Never use <i>that</i> after a comma.',
      ],
    },
    'tense-used-to': {
      plain: [
        '<b>used to + verb</b> = a past habit. It is not true now.<br>“I <b>used to</b> smoke.” (I don’t now.)',
        '<b>would + verb</b> = repeated past actions, often in stories.<br>“Every summer we <b>would</b> go to the beach.”',
        '<b>be used to + -ing</b> = it is normal for me.<br>“I’m <b>used to working</b> late.”',
        '<b>get used to + -ing</b> = it is becoming normal.<br>“I’m <b>getting used to</b> the heat.”',
      ],
    },
    'tense-choose': {
      plain: [
        'Most tense mistakes don’t come from forgetting a form. They come from choosing the wrong one.',
        'So ask two questions every time.<br><b>1. When?</b> Past, now or future.<br><b>2. How do I see it?</b> A whole fact, in progress, or connected to a later moment.',
        'Then listen for signal words:<br><i>yesterday, ago, last week</i> → past simple<br><i>since, for, yet, so far</i> → present perfect<br><i>now, at the moment</i> → present continuous',
        'The decision tree below turns the questions into clicks. Do it ten times. Then the choice becomes automatic.',
      ],
    },
    'tense-families': {
      plain: [
        'Every tense is built from small blocks.',
        '<b>be + -ing</b> → continuous: <i>is working</i><br><b>have + past participle</b> → perfect: <i>has worked</i><br><b>have been + -ing</b> → perfect continuous: <i>has been working</i>',
        'To change the <b>time</b>, change only the first helper verb:<br><i>has worked → had worked → will have worked</i>',
        'The blocks always come in the same order:<br><b>time → have → be → main verb</b>',
      ],
    },
    'tense-stories': {
      plain: [
        'Real texts use more than one tense. Each type of text has a pattern.',
        '<b>Stand-up:</b> yesterday (past simple) → today (present continuous) → next (will / going to).',
        '<b>Incident report:</b> the timeline in the past simple, then the present perfect for “since then”.',
        '<b>Status update:</b> present perfect (“we’ve completed…”) + future forms (“we’re going to…”).',
        'Below, every verb is coloured by tense. Tap a verb to see why.',
      ],
    },
    'tense-office-fix': {
      plain: [
        'At work, five tense traps cause most problems:',
        '1. <i>yesterday / last week</i> with the present perfect<br>2. <i>since / so far / yet</i> with the wrong tense<br>3. <i>will</i> after <i>when / if</i><br>4. no <i>will</i> for promises<br>5. <i>-ing</i> on verbs like <i>understand</i>',
        'Good news: office emails repeat the same phrases. Learn them once in the right tense.<br><i>I’ve attached… · I’ll get back to you… · We’re looking into it… · It has been fixed…</i>',
        'Below, fix real messages. Tap each mistake and read why.',
      ],
    },
    'tense-drill-lesson': {
      plain: [
        'Knowing the rules is not enough. When you speak, you have half a second to choose.',
        'Speed comes from <b>short practice, often</b> — not from reading more rules.',
        'The drill gives you ten sentences. Type the verb fast. Then say the sentence out loud.',
        'Use three steps:<br><b>time word → when? → how?</b><br><i>“since Monday” → connected to now → still going → has been failing</i>',
      ],
    },

    // ---------------- batch 5: start here + fix common mistakes ----------------
    'en-how-to-learn': {
      plain: [
        'You don’t learn a language by reading rules once. You learn it by meeting the same words again and again.',
        'Fast learners follow a simple loop:<br><b>1. Input</b> — listen and read a lot<br><b>2. Notice</b> — spot useful phrases<br><b>3. Output</b> — use them when you speak and write<br><b>4. Review</b> — bring them back before you forget',
        '<b>20 minutes every day</b> is better than three hours on Sunday. Memory needs repeated contact.',
        'Learn <b>chunks</b>, not single words.<br><i>make a decision · as far as I know · I’m looking forward to it</i>',
        'A chunk gives you the grammar and the right word partners for free.',
      ],
    },
    'en-cefr': {
      plain: [
        'The <b>CEFR</b> is the international scale for language levels.',
        'It has six levels:<br><b>A1, A2</b> — basic<br><b>B1, B2</b> — independent<br><b>C1, C2</b> — very good',
        'Each level says what you <b>can do</b> — not how many rules you know.<br>B1: describe experiences, give simple reasons.<br>B2: take part in a meeting, argue a point.',
        'For most international jobs, <b>B2</b> is the usual minimum.',
        'Your skills can be at different levels. Many people read at B2 but speak at B1. That is normal.',
      ],
    },
    'en-parts-of-speech': {
      plain: [
        'Every word in a sentence has a <b>job</b>. The job is its <b>part of speech</b>.',
        'The main jobs:<br><b>noun</b> — a thing: <i>email</i><br><b>verb</b> — an action: <i>send</i><br><b>adjective</b> — describes a noun: <i>urgent</i><br><b>adverb</b> — describes a verb: <i>quickly</i>',
        'Also: <b>pronouns</b> (<i>she, it</i>), <b>prepositions</b> (<i>in, on</i>), <b>connectors</b> (<i>and, but</i>).',
        'One word can have different jobs:<br>“I sent an <b>email</b>.” (noun)<br>“I’ll <b>email</b> you.” (verb)',
        'So ask: what does the word do in <b>this</b> sentence?',
      ],
    },
    'en-word-order': {
      plain: [
        'In English, word order shows the meaning.<br>“The dog bit the man.” ≠ “The man bit the dog.”',
        'The basic order: <b>who → does → what</b>.<br>“<b>She</b> <b>presented</b> <b>the results</b>.”',
        'Then: <b>how → where → when</b>.<br>“She presented the results <i>clearly</i> <i>at the meeting</i> <i>on Monday</i>.”',
        'In Hindi the verb comes at the end. In English it comes <b>early</b>, right after the subject.',
        'Never put a word between a verb and its object.<br>✅ “I <b>like coffee</b> very much.” ❌ “I like very much coffee.”',
      ],
    },
    'fix-grammar-top': {
      plain: [
        'Most learners make the same few grammar mistakes again and again.',
        'Good news: each one has a short, clear rule.',
        'These mistakes often come from your first language. For example, “I am agree” comes from Hindi “मैं सहमत हूँ”.',
        'Find <b>your</b> top two or three. Focus on them.',
        'People still understand you with these mistakes. But fixing them makes you sound more professional.',
      ],
    },
    'fix-prepositions': {
      plain: [
        'Prepositions are small words: <i>in, on, at, to, with, about</i>.',
        'They are hard because they often don’t follow logic. Translating from Hindi often gives the wrong one.',
        'Two types of mistake:<br><b>1. An extra one:</b> “discuss <s>about</s>” → <i>discuss</i><br><b>2. The wrong one:</b> “depend <s>of</s>” → <i>depend <b>on</b></i>',
        'The fix: learn the word <b>with</b> its preposition, as one chunk.<br><i>depend on · good at · interested in · reply to</i>',
      ],
    },
    'fix-articles-plurals': {
      plain: [
        'Some nouns are <b>uncountable</b>. They have no -s and no <i>a / an</i>.<br><i>information, advice, feedback, equipment, software, news</i>',
        '✅ “some advice” ❌ “an advice” · ✅ “information” ❌ “informations”',
        'To count them, use a unit: <i>a piece of advice · a piece of information</i>',
        'Use <b>a / an</b> with jobs: “I’m <b>an</b> engineer.”',
        'After <b>one of</b>, use a plural: “one of my <b>colleagues</b>”.',
      ],
    },
    'fix-word-choice': {
      plain: [
        'Every region has its own English. Indian English has words like <i>prepone</i>, <i>do the needful</i>, <i>out of station</i>.',
        'These are <b>not wrong</b>. They are normal and clear in India.',
        'But colleagues from other countries may not know them. Some even mean something different:<br><i>pass out</i> = faint (not “graduate”)<br><i>revert</i> = go back (not “reply”)',
        'So with an international team, choose words <b>everyone</b> knows:<br><i>prepone → bring forward · revert → reply · out of station → travelling</i>',
      ],
    },
    'fix-politeness': {
      plain: [
        'Many learners sound rude without wanting to.',
        'In English, a direct order sounds like a boss — even with “please”.<br>“Send me the file.” 😬',
        'Polite English uses <b>questions</b>, not orders:<br>“<b>Could you</b> send me the file?”',
        'Use <i>I’d like</i> instead of <i>I want</i>. Add small softeners: <i>just, a bit, would you mind…</i>',
        'In chat, a greeting and a “thanks” take three seconds — and make a big difference.',
        'But if something is urgent (production is down), be clear and direct.',
      ],
    },

    // ---------------- batch 6: speaking + writing (with a Hindi summary) ----------------
    'speak-fluency': {
      plain: [
        'Fluency is not speaking fast. It is not “no mistakes”. It is <b>keeping the conversation moving</b>.',
        'Native speakers also pause and search for words. They just use small phrases to fill the gap.',
        'Need time? Use a phrase, not silence:<br>“<b>Let me think…</b>” · “<b>That’s a good question.</b>”',
        'Forgot a word? Describe it:<br>“It’s the thing you use to…”',
        'Think in <b>chunks</b>, not single words: <i>to be honest · as far as I know</i>. Don’t translate word by word from Hindi.',
      ],
      hi: 'धाराप्रवाह = बातचीत चलती रहे। शब्द भूलो तो रुको मत — समझाओ। रुकने के लिए “Let me think…” जैसे वाक्य रखो।',
    },
    'speak-small-talk': {
      plain: [
        'Small talk is a short, light chat — at the coffee machine, before a meeting, in the lift.',
        'The goal is not deep ideas. The goal is to be <b>friendly</b>.',
        'It works like tennis. Hit the ball back:<br>1. answer<br>2. add one detail<br>3. ask something back',
        '“How was your weekend?” → “Good, thanks! I went to the beach. How about you?”',
        'Safe topics: weekend, travel, weather, food, hobbies.<br>Avoid: salary, religion, politics, age.',
      ],
      hi: 'स्मॉल टॉक = हल्की-फुल्की बातचीत। जवाब दो + एक बात जोड़ो + वापस सवाल पूछो। सैलरी, धर्म, राजनीति से बचो।',
    },
    'speak-intro': {
      plain: [
        'At work, you introduce yourself often: a new team, a new client, a video call.',
        'Keep it short: <b>name + role + one useful detail</b>.<br>“Hi, I’m Ravi. I’m a DevOps engineer. I look after our build pipeline.”',
        'Introducing two people? Say who each one is and what they have in common.',
        '“Tell me about yourself” → <b>now → before → next</b>.<br>What you do now. How you got here. What you want next. About one minute.',
      ],
      hi: 'परिचय छोटा रखो: नाम + पद + एक काम की बात। “Tell me about yourself” = अभी → पहले → आगे।',
    },
    'speak-opinions': {
      plain: [
        'Give your opinion with a <b>reason</b>. It sounds confident.<br>“I think we should wait, <b>because</b> the tests aren’t finished.”',
        'English speakers make disagreement <b>softer</b>.<br>Not “You’re wrong.”<br>But “<b>I see your point, but…</b>” or “<b>I’m not sure I agree.</b>”',
        'The message is still clear. It just sounds respectful.',
        'Agreement has levels:<br><i>I couldn’t agree more</i> (100%) → <i>I suppose so</i> (weak) → <i>I completely disagree</i> (0%)',
      ],
      hi: 'राय दो तो वजह भी दो (because…)। असहमति नरमी से: “I see your point, but…” — “You’re wrong” नहीं।',
    },
    'speak-clarify': {
      plain: [
        'Not understanding is normal. Native speakers ask “Sorry, what was that?” all the time.',
        'The real problem is <b>pretending</b> you understood.',
        'Three tools:<br><b>Repeat:</b> “Sorry, could you say that again?”<br><b>Explain:</b> “What do you mean by…?”<br><b>Check:</b> “So you’re saying that…?”',
        'Be specific. Ask only about the part you missed:<br>“Sorry, you need it by <b>when</b>?”',
      ],
      hi: 'समझ न आए तो पूछना बिलकुल सामान्य है। समझने का नाटक मत करो — “Could you say that again?” या “What do you mean by…?”',
    },
    'speak-meetings': {
      plain: [
        'A meeting has three parts:<br><b>open</b> — purpose and agenda<br><b>discuss</b> — ideas, agree, disagree<br><b>close</b> — summary and action items',
        'Each part has its own phrases. Learn them, and you always know what to say.',
        'The hardest part is getting into the talk. Don’t wait for perfect silence.<br>“<b>Can I just add something?</b>” · “<b>Sorry to interrupt, but…</b>”',
        'End with clear actions: <b>who</b> does <b>what</b> by <b>when</b>.<br>“<b>So, just to recap…</b>”',
      ],
      hi: 'मीटिंग = शुरुआत → चर्चा → समापन। बोलने के लिए चुप्पी का इंतज़ार मत करो: “Can I just add something?”',
    },
    'speak-calls': {
      plain: [
        'Calls are harder than face-to-face. No body language, and sometimes a bad line.',
        'So calls use many fixed phrases. Learn them, and half the call is easy.',
        'Video call classics:<br><i>You’re on mute. · You’re breaking up. · Can you see my screen?</i>',
        'Names and numbers are where mistakes happen.<br>Spell names: “A for Alpha, B for Bravo…”<br>Say numbers in small groups.<br>Always <b>read back</b> what you wrote.',
      ],
      hi: 'कॉल पर तय वाक्य काम आते हैं (You’re on mute)। नाम और नंबर हमेशा दोहराकर पक्का करो।',
    },
    'speak-present': {
      plain: [
        'Listeners can’t scroll back. So give them a map.',
        'Signposts:<br><i>First, … · Moving on to… · To sum up, …</i>',
        'For demos: say <b>what</b> it does before <b>how</b> it works.<br>“This service sends a message every time an order is paid.”',
        'Questions are good — people are listening.<br>Thank them. Answer briefly. Check: “<b>Does that answer your question?</b>”',
        'Don’t know? Say so: “Good question — I’ll check and get back to you.”',
      ],
      hi: 'प्रेज़ेंटेशन में First / Moving on / To sum up से रास्ता दिखाओ। जवाब न पता हो तो कहो: “I’ll check and get back to you.”',
    },
    'speak-story': {
      plain: [
        'A good story has three parts: a <b>setting</b>, a <b>problem</b>, an <b>ending</b>.',
        'Use the right past tenses:<br><b>past continuous</b> — the background: “I <b>was working</b> from home…”<br><b>past simple</b> — the main events: “…when the power <b>went</b> off.”',
        'Order words keep it clear: <i>first · then · after that · in the end</i>.',
        'When you listen, react:<br>“<b>Really?</b>” · “<b>What happened next?</b>” · “<b>That must have been stressful!</b>”',
      ],
      hi: 'कहानी = माहौल → समस्या → अंत। पृष्ठभूमि past continuous में, मुख्य घटनाएँ past simple में।',
    },
    'write-sentences': {
      plain: [
        'Clear writing starts with clear sentences.',
        'Rule 1: <b>one main idea per sentence</b>. If you read it twice, it’s too long. Split it.',
        'Rule 2: put the <b>subject and verb early</b>.<br>✅ “The team fixed the bug.”<br>❌ “The team, after several days of checking logs from three servers, finally fixed the bug.”',
        'Rule 3: use the <b>active voice</b>. It says who did what: “We updated the server.”',
        'Avoid two sentences joined only by a comma. Use a full stop.',
      ],
      hi: 'एक वाक्य = एक बात। कर्ता और क्रिया शुरू में रखो। लंबा वाक्य दो में तोड़ दो।',
    },
    'write-punctuation': {
      plain: [
        'Punctuation is like traffic signs.<br><b>.</b> = stop<br><b>,</b> = short pause<br><b>:</b> = here comes the detail',
        'Two common problems:<br>1. a <b>comma</b> between two full sentences — use a full stop<br>2. <b>apostrophes</b>: <i>it’s</i> (it is) vs <i>its</i> (belongs to it)',
        'British and American English are a little different. Both are fine. Just be consistent.',
      ],
      hi: 'दो पूरे वाक्यों के बीच सिर्फ़ कॉमा नहीं — फ़ुल स्टॉप लगाओ। it’s = it is, its = उसका।',
    },
    'write-linking': {
      plain: [
        'Linking words show how ideas connect:<br><i>also</i> (add) · <i>however</i> (contrast) · <i>because</i> (reason) · <i>so</i> (result) · <i>for example</i>',
        'Without them, writing feels like a list.',
        'Each one has its own grammar:<br><i>because, although</i> → inside one sentence<br><i>However, Therefore,</i> → start a new sentence + comma<br><i>despite, due to</i> + noun',
        'Don’t use too many. Simple <i>and, but, so</i> are fine in work emails.',
      ],
      hi: 'जोड़ने वाले शब्द विचारों का रिश्ता दिखाते हैं। However नया वाक्य शुरू करता है; despite के बाद सिर्फ़ noun।',
    },
    'write-email': {
      plain: [
        'A good work email answers three questions in the first two lines:<br><b>What is it about? What do you need? By when?</b>',
        'Busy people read the subject and the first line. Sometimes nothing else.',
        'Structure:<br>subject → greeting → why you write → details → clear request → closing → name',
        '<b>One email, one topic.</b> Three topics? Send three emails, or use numbered points.',
        'New or senior person: “Dear Ms Khan” … “Kind regards”.<br>Colleague: “Hi Sara” … “Thanks”.',
      ],
      hi: 'अच्छा ईमेल शुरू की दो लाइनों में बताए: किस बारे में, क्या चाहिए, कब तक। एक ईमेल = एक विषय।',
    },
    'write-tone': {
      plain: [
        'In writing, people can’t see your face. A short message can look cold or angry.<br>“Send me the file.” · “Why is this late?”',
        'Use <b>softeners</b>:<br><i>Could you…? · just · a bit · I was wondering if…</i>',
        'Softeners don’t make you weak. They make it easier to say yes.',
        'Be clear about <b>what</b> you need. Be kind in <b>how</b> you say it.',
        'Avoid ALL CAPS and “!!!”. They look like shouting.',
      ],
      hi: 'लिखते समय चेहरा नहीं दिखता, इसलिए छोटा मैसेज रूखा लग सकता है। “Could you…?” और “just” से नरमी लाओ।',
    },
    'write-concise': {
      plain: [
        'Busy readers skim. Extra words hide your main point.',
        'Short writing is not rude. It <b>respects the reader’s time</b>.',
        'Three habits:<br>1. cut long phrases: <i>in order to</i> → <i>to</i><br>2. use plain words: <i>use</i>, not <i>utilise</i><br>3. <b>main point first</b> — the request or decision in line one',
        'For steps, options or questions, use bullet points.',
      ],
      hi: 'कम शब्दों में लिखो — मुख्य बात पहली लाइन में। लंबे वाक्यांश छोटे करो (in order to → to)।',
    },
    'write-chat': {
      plain: [
        'Work chat is more relaxed than email. But it is still work.',
        'Aim for <b>short and polite</b>: a greeting, the full question, and enough context.',
        'Don’t send only “Hi” and wait. Put the greeting and the question in <b>one message</b>.<br>“Hi Sara, could you share the test report when you’re free? Thanks!”',
        'Use threads. React with an emoji to say “seen” or “done”.',
      ],
      hi: 'चैट में सिर्फ़ “Hi” भेजकर इंतज़ार मत करो — नमस्ते और पूरा सवाल एक ही मैसेज में लिखो।',
    },

    // ---------------- batch 7: pronunciation + vocabulary (with a Hindi summary) ----------------
    'snd-ipa': {
      plain: [
        'English has 26 letters but about <b>44 sounds</b>. So spelling doesn’t tell you how to say a word.<br><i>though · through · tough</i> — all different!',
        'The <b>IPA</b> gives every sound <b>one symbol</b>. Dictionaries show it like this: <i>water</i> /ˈwɔːtə/',
        'Three marks matter most:<br><b>ˈ</b> = the next part is stressed<br><b>ː</b> = a long vowel<br><b>ˌ</b> = a weaker stress',
        'Learn the symbols once. Then you can say any new word you look up.',
      ],
      hi: 'अंग्रेज़ी में 26 अक्षर पर लगभग 44 आवाज़ें हैं, इसलिए स्पेलिंग से उच्चारण पता नहीं चलता। IPA हर आवाज़ का एक चिह्न देता है।',
    },
    'snd-vowels': {
      plain: [
        'A small vowel change can change the word.<br><i>ship / sheep · full / fool</i>',
        'Long vowels are not only longer. The mouth is different too.<br>/iː/ (sheep) — lips spread like a smile<br>/ɪ/ (ship) — short and relaxed',
        'The most common sound in English is the <b>schwa</b> /ə/ — a short, soft “uh”.',
        'It is used in weak syllables:<br><u>a</u>bout · c<u>o</u>mputer · doct<u>o</u>r',
      ],
      hi: 'छोटे-लंबे स्वर से शब्द बदल जाता है (ship / sheep)। अंग्रेज़ी की सबसे आम आवाज़ “schwa” /ə/ है — हल्का “अ”।',
    },
    'snd-consonants': {
      plain: [
        'Some English sounds don’t exist in Hindi. So people use a near sound.<br>“I <b>s</b>ink so” instead of “I <b>th</b>ink so”<br>“<b>w</b>ery” instead of “<b>v</b>ery”',
        'Often people still understand. But sometimes the word changes: <i>thin / thing</i>.',
        'Every sound is made in one place: lips, teeth or tongue. Learn <b>where</b>, then practise slowly.',
        'Many sounds come in pairs. Put your hand on your throat:<br>/s/ — no buzz · /z/ — buzz<br>/f/ — no buzz · /v/ — buzz',
      ],
      hi: 'th, v, w जैसी आवाज़ें हिंदी से अलग हैं। v के लिए ऊपर के दाँत नीचे के होंठ पर; w के लिए होंठ गोल।',
    },
    'snd-word-stress': {
      plain: [
        'Every long word has one <b>strong part</b>. It is louder and longer.<br>de<b>VEL</b>op · <b>MEET</b>ing · com<b>PU</b>ter',
        'Wrong stress can make a correct word hard to understand — even more than a wrong sound.',
        'Some patterns help:<br>two-part nouns → stress the first part: <b>OF</b>fice<br>two-part verbs → stress the second: re<b>PLY</b><br><i>-tion, -ic, -ity</i> → stress just before: in<b>FOR</b>mation',
      ],
      hi: 'हर लंबे शब्द में एक हिस्सा ज़ोर से बोला जाता है (deVELop)। ग़लत ज़ोर से सही शब्द भी समझ नहीं आता।',
    },
    'snd-sentence-stress': {
      plain: [
        'In a sentence, not every word is strong.',
        '<b>Strong:</b> words with meaning — nouns, main verbs, adjectives, <i>not</i>.<br><b>Weak:</b> small grammar words — <i>a, the, to, of, for, can</i>.',
        'Weak words become very short:<br><i>to</i> → /tə/ · <i>for</i> → /fə/ · <i>can</i> → /kən/',
        'Move the stress to change the meaning:<br>“<b>I</b> didn’t take your laptop.” (someone else did)<br>“I didn’t take <b>your</b> laptop.” (I took another one)',
      ],
      hi: 'वाक्य में अर्थ वाले शब्द ज़ोर से, छोटे शब्द (a, the, to) हल्के बोलो। इससे अंग्रेज़ी की लय बनती है।',
    },
    'snd-connected': {
      plain: [
        'Native speakers don’t say words one by one. Words join together.',
        'That is why you can <b>read</b> a sentence but not <b>catch</b> it when you hear it.',
        'Three things happen:<br><b>linking</b>: “turn it off” → “tur-ni-toff”<br><b>dropping</b>: “next week” → “neks week”<br><b>blending</b>: “did you” → “didja”',
        'Spoken: <i>gonna, wanna, gotta</i>. Understand them — but never write them in emails.',
      ],
      hi: 'बोलते समय शब्द आपस में जुड़ जाते हैं (did you → didja)। इन्हें समझना ज़रूरी है, पर ईमेल में gonna / wanna मत लिखो।',
    },
    'snd-endings': {
      plain: [
        'The <b>-ed</b> ending has three sounds:<br>/t/ → worked<br>/d/ → played<br>/ɪd/ → wanted (only after t or d)',
        'The <b>-s</b> ending also has three sounds:<br>/s/ → works<br>/z/ → plays<br>/ɪz/ → watches, pages',
        'The extra syllable (/ɪd/, /ɪz/) comes only after certain sounds. “worked” is one syllable — not “work-ed”.',
      ],
      hi: '-ed के तीन उच्चारण: worked (ट), played (ड), wanted (इड)। “work-ed” मत बोलो — एक ही अक्षर: वर्क्ट।',
    },
    'snd-intonation': {
      plain: [
        'Intonation is the music of speech. Your voice goes up ↗ or down ↘.',
        '<b>Down ↘</b> — statements and wh- questions:<br>“Where do you work? ↘”',
        '<b>Up ↗</b> — yes/no questions and surprise:<br>“Are you ready? ↗”',
        'A very flat voice can sound bored or unfriendly — even with polite words.',
      ],
      hi: 'आवाज़ का उतार-चढ़ाव: बयान और wh- सवाल में नीचे ↘, हाँ/ना वाले सवाल में ऊपर ↗। एक जैसी सपाट आवाज़ रूखी लगती है।',
    },
    'snd-listening': {
      plain: [
        'Listening is hard. Real speech is fast and joined, and you hear it only once.',
        'Good news: listening is like a muscle. You can train it.',
        '<b>Easy listening, a lot</b> — series, podcasts, YouTube. For speed.<br><b>Short clips, many times</b> — 1–2 minutes. Replay, write it down, check.',
        '<b>Shadowing</b>: play a sentence and speak with the speaker. Copy the rhythm.',
        'Listen to many accents — American, British, Indian, Australian.',
      ],
      hi: 'सुनने की ताक़त अभ्यास से बढ़ती है: बहुत सारा आसान सुनो, और छोटे क्लिप बार-बार सुनकर लिखो। Shadowing = साथ-साथ बोलना।',
    },
    'vocab-how': {
      plain: [
        'A word from a list (<i>deadline = the last day</i>) is learned fast — and forgotten fast.',
        'Words stay when you meet them <b>in real sentences</b>, and learn them <b>with partners</b>:<br><i>meet a deadline · miss a deadline · a tight deadline</i>',
        'You understand about twice as many words as you use. The goal: move words from “I understand” to “I use”.',
        'For each new word: write <b>your own</b> sentence. Review it after 1 day, 3 days, 1 week and 1 month.',
      ],
      hi: 'शब्द अकेले नहीं, साथी शब्दों के साथ सीखो (meet a deadline)। अपना वाक्य बनाओ और 1 दिन, 3 दिन, 1 हफ़्ते बाद दोहराओ।',
    },
    'vocab-families': {
      plain: [
        'Many words come in families:<br><i>decide</i> (verb) · <i>decision</i> (noun) · <i>decisive</i> (adjective)',
        'The ending tells you the job:<br><i>-tion, -ment, -ness</i> → noun<br><i>-ive, -able, -ful</i> → adjective<br><i>-ly</i> → adverb',
        'Learn the whole family. It fixes mistakes like:<br>❌ “He is a very <b>success</b> engineer.” ✅ “a very <b>successful</b> engineer”',
      ],
      hi: 'एक शब्द का पूरा परिवार सीखो: decide → decision → decisive। शब्द का अंत बताता है कि वह noun है या adjective।',
    },
    'vocab-prefix-suffix': {
      plain: [
        'Long words are built from small parts, like Lego.',
        'A <b>prefix</b> at the start changes the meaning:<br><i>un</i> + clear = not clear · <i>re</i> + start = start again',
        'A <b>suffix</b> at the end changes the job:<br>use → use<b>ful</b> → use<b>less</b>',
        'Know the parts, and you can guess new words.<br><i>misconfigure</i> = mis (wrongly) + configure',
      ],
      hi: 'लंबे शब्द छोटे हिस्सों से बनते हैं: un (नहीं), re (फिर से), mis (ग़लत)। हिस्से पहचानो, नए शब्द का अर्थ समझ आ जाएगा।',
    },
    'vocab-collocations': {
      plain: [
        'Some words naturally go together. These are <b>collocations</b>.',
        '✅ <i>make a mistake</i> ❌ do a mistake<br>✅ <i>heavy traffic</i> ❌ strong traffic<br>✅ <i>take a decision / make a decision</i>',
        'There is often no logic. It is just what people say.',
        'With the right partner words, simple English sounds natural.',
        'A few verbs do a lot of work: <b>make, do, take, have, give</b>.',
      ],
      hi: 'कुछ शब्द हमेशा साथ आते हैं: make a mistake (do नहीं)। तर्क नहीं ढूँढो — जोड़ी में याद करो।',
    },
    'vocab-phrasal': {
      plain: [
        'A phrasal verb = verb + small word (<i>up, out, off, back</i>). Together they have a new meaning.<br><i>find out</i> = discover · <i>put off</i> = postpone · <i>look into</i> = investigate',
        'People use them all the time when they speak. They sound less formal than one-word verbs.',
        'The small words have some logic:<br><b>up</b> = complete, more<br><b>out</b> = remove, discover<br><b>off</b> = stop<br><b>back</b> = return',
      ],
      hi: 'Phrasal verb = क्रिया + छोटा शब्द, और अर्थ नया: find out = पता करना, put off = टालना। बोलचाल में बहुत आम।',
    },
    'vocab-idioms': {
      plain: [
        'An idiom has a meaning you can’t guess from its words.<br>“The ball is in your court.” = It’s your turn to decide.',
        'Office idioms you will hear:<br><i>on the same page · touch base · keep me in the loop · a heads-up</i>',
        'You need to <b>understand</b> them. But you don’t need to <b>use</b> many.',
        'Idioms must be exact (“same <b>page</b>”, not “paper”). One idiom is natural. Five in one email sounds strange.',
      ],
      hi: 'मुहावरे का अर्थ शब्दों से नहीं निकलता। ऑफ़िस के मुहावरे समझना ज़रूरी है, पर ख़ुद कम इस्तेमाल करो।',
    },
    'vocab-register': {
      plain: [
        '<b>Register</b> = how formal your words are.',
        '<i>Can you help me?</i> — neutral<br><i>Could you assist me?</i> — formal<br><i>Can you give me a hand?</i> — informal',
        'Formal words are often longer: <i>obtain, require, commence</i>.<br>Everyday words are short: <i>get, need, start</i>.',
        'For most work emails and chats, <b>neutral</b> is perfect.',
        'Don’t mix them. “Dear Sir, wanna meet?” 😬',
      ],
      hi: 'ज़्यादातर ऑफ़िस ईमेल के लिए सामान्य (neutral) भाषा सबसे अच्छी है — न बहुत औपचारिक, न बहुत अनौपचारिक।',
    },
    'vocab-synonyms': {
      plain: [
        'Some words look the same but work differently.<br>You <b>tell someone</b> something. You <b>say something</b>.',
        'Some words are steps on a scale:<br><i>good → great → excellent → outstanding</i>',
        'Don’t use <i>very</i> for everything. One strong word is better:<br><i>very big</i> → <b>huge</b> · <i>very tired</i> → <b>exhausted</b> · <i>very important</i> → <b>crucial</b>',
      ],
      hi: 'हर जगह “very” मत लगाओ — एक मज़बूत शब्द बेहतर है: very important → crucial। tell someone, say something।',
    },
    'vocab-confusing': {
      plain: [
        'Some words look or sound almost the same:<br><i>affect / effect · lose / loose · its / it’s · then / than</i>',
        'A spell checker can’t help — both are real words.',
        'Some are “false friends”:<br><i>actually</i> ≠ now (now = <i>currently</i>)<br><i>sensible</i> ≠ easily hurt (that is <i>sensitive</i>)',
        'For each pair, learn one quick test.<br><b>a</b>ffect = <b>a</b>ction (verb) · <b>e</b>ffect = <b>e</b>nd result (noun)',
      ],
      hi: 'मिलते-जुलते शब्दों में फ़र्क़ याद रखो: then (फिर) / than (से), actually (असल में) ≠ currently (अभी)।',
    },
  };

  en.simple = SIMPLE;
  // swap in the simple intro; keep the original for "Read the longer explanation"
  Object.entries(SIMPLE).forEach(([id, x]) => {
    const L = en.byId()[id];
    if (!L) return;
    L.plainLong = L.plain;
    L.plain = x.plain;
    L.hi = x.hi;
  });

  // 🧠 "Remember this" in Hindi for the grammar lessons (start, core, tense, fix): the one rule, explained.
  // Shown inside the Remember card on the lesson page and in the short version. Shape: { lessonId: 'Hindi' }
  const REMEMBER_HI = {
    'en-how-to-learn': 'सुनो-पढ़ो → ध्यान दो → ख़ुद बोलो-लिखो → दोहराओ। रोज़ थोड़ा-थोड़ा, पूरे वाक्यांश (chunks) में सीखो।',
    'en-cefr': 'A = शुरुआती, B = आत्मनिर्भर, C = माहिर। लेवल यह नापता है कि आप अंग्रेज़ी में क्या कर सकते हैं।',
    'en-parts-of-speech': 'पूछो: “यह शब्द यहाँ क्या काम कर रहा है?” — वही उसका part of speech है।',
    'en-word-order': 'अंग्रेज़ी का क्रम: कौन → करता है → क्या → कैसे → कहाँ → कब। (हिंदी की तरह क्रिया आख़िर में नहीं।)',
    'en-auxiliaries': 'सहायक क्रिया नहीं है? do जोड़ो। सवाल में सहायक क्रिया subject से पहले। नकार में सहायक क्रिया + not।',
    'core-be-have': 'be = आप क्या हैं (उम्र, काम, भावना, जगह)। have = आपके पास क्या है या आप क्या करते हैं (मीटिंग, लंच)।',
    'core-pres-simple': 'he / she / it के साथ क्रिया में -s लगाओ। does / doesn’t हो तो -s वहाँ चला जाता है: She works · Does she work?',
    'core-pres-cont': 'अभी या कुछ समय के लिए → am/is/are + -ing। हमेशा या आदत → present simple। know, want जैसे शब्दों में -ing नहीं।',
    'core-questions': 'सवाल का क्रम: प्रश्न-शब्द · सहायक क्रिया · कर्ता · मुख्य क्रिया (Where do you work?)।',
    'core-articles': 'a / an = कई में से कोई एक (नई बात)। the = वह ख़ास चीज़ जो हम दोनों जानते हैं। कुछ नहीं = आम तौर पर।',
    'core-nouns': 'गिन सकते हैं? → many / a few / a। नहीं गिन सकते? → much / a little / a piece of। some, any, a lot of → दोनों के साथ।',
    'core-pronouns': 'क्रिया से पहले I, क्रिया के बाद me, संज्ञा से पहले my, अकेले mine।',
    'core-prep-time': 'IN लंबा समय (महीना, साल) · ON दिन और तारीख़ · AT ठीक समय। next / last / this / every के साथ कोई preposition नहीं।',
    'core-prep-place': 'IN किसी जगह के अंदर · ON सतह पर · AT एक बिंदु पर। शहर में arrive IN, इमारत पर arrive AT।',
    'core-adj-adv': 'Adjective संज्ञा के बारे में (a careful driver), adverb क्रिया के बारे में (drives carefully)। -ed = मैं कैसा महसूस करता हूँ, -ing = चीज़ कैसी है।',
    'core-comparatives': 'छोटे शब्द: -er / the -est। लंबे शब्द: more / the most। good → better → best। बराबर: as … as। (“more better” नहीं)',
    'core-frequency': 'often, always जैसे शब्द मुख्य क्रिया से पहले, लेकिन be के बाद: I often work late. I’m often late.',
    'core-there-is': 'There is / are = कुछ मौजूद है (नई जानकारी)। It = वह चीज़ जो पहले से पता है, या मौसम / समय / दूरी।',
    'tense-overview': 'Tense = समय (भूत / वर्तमान / भविष्य) + रूप (simple / continuous / perfect / perfect continuous)। 3 × 4 = 12 tense।',
    'tense-past-simple': 'भूतकाल सिर्फ़ एक बार दिखाओ: went या did … go — कभी “did … went” नहीं।',
    'tense-past-cont': 'लंबी चलती हुई क्रिया = was/were + -ing। बीच में आई छोटी घटना = past simple।',
    'tense-pres-perf': 'ख़त्म हुआ समय (yesterday, last year, ago) → past simple। समय नहीं या समय अभी चल रहा (ever, this week, since) → present perfect।',
    'tense-pres-perf-cont': 'कितनी देर से? → have been + -ing। कितना / कितने? → have + V3।',
    'tense-past-perf': 'भूतकाल की दो घटनाएँ? जो पहले हुई, वह had + V3 बन सकती है।',
    'tense-future': 'अभी फ़ैसला → will। पहले से तय → going to। कैलेंडर में तय → present continuous। टाइम-टेबल → present simple।',
    'tense-modals-ability': 'can, could, should + क्रिया का मूल रूप: “to” नहीं, “-s” नहीं। He can speak. Could you help?',
    'tense-modals-deduction': 'mustn’t = मना है। don’t have to = ज़रूरी नहीं (चाहो तो कर सकते हो)।',
    'tense-conditionals': 'if वाले हिस्से में will या would नहीं। उसकी जगह tense एक क़दम पीछे जाता है।',
    'tense-passive': 'Passive = be (किसी भी tense में) + V3। tense हमेशा be में दिखता है।',
    'tense-reported': 'say something (to someone) — tell someone something। “told that” नहीं, “told me that”।',
    'tense-gerund-inf': 'preposition के बाद हमेशा -ing। look forward to meeting भी (to meet नहीं)।',
    'tense-relative': 'कॉमा वाली अतिरिक्त जानकारी में “that” नहीं, which / who लगाओ।',
    'tense-used-to': 'used to do = पुरानी आदत (अब नहीं)। be / get used to doing = आदत होना / आदत पड़ना।',
    'tense-choose': 'दो सवाल पूछो: कब? (भूत / अभी / भविष्य) और कैसे देखता हूँ? (पूरा · चल रहा · बाद से जुड़ा · बाद तक चलता हुआ)।',
    'tense-families': 'Continuous = be + -ing। Perfect = have + V3। Perfect continuous = have been + -ing। समय बदलना है तो सिर्फ़ पहली सहायक क्रिया बदलो।',
    'tense-stories': 'स्टैंड-अप: did → am doing → will। इंसिडेंट: past simple में घटनाएँ, “since then” के लिए present perfect।',
    'tense-office-fix': 'भेजने से पहले: ख़त्म हुआ समय → past simple; since / so far / yet → present perfect; when / as soon as के बाद → present simple; वादा → will।',
    'tense-drill-lesson': 'आदत बनाओ: समय वाला शब्द → कब? → कैसे देखता हूँ? हफ़्ते में एक घंटे से बेहतर है रोज़ दस वाक्य।',
    'fix-grammar-top': 'He doesn’t · I agree · people are · it’s raining · better · Where are you going? · I didn’t go — ये सबसे आम ग़लतियाँ हैं।',
    'fix-prepositions': 'शब्द के साथ उसका preposition सीखो: depend on, good at, interested in — और discuss के साथ कुछ नहीं।',
    'fix-tenses': 'since/for + अब भी सच → have worked · yesterday / ago / last → worked · when I arrive (when I will arrive नहीं)।',
    'fix-articles-plurals': 'information, advice, software, feedback, equipment में -s नहीं · पेशे से पहले a/an (I’m an engineer) · one of + बहुवचन।',
    'fix-word-choice': 'ये ग़लत नहीं, बस लोकल हैं। ग्लोबल टीम के लिए वो शब्द चुनो जो सब समझें (revert → reply, prepone → bring forward)।',
    'fix-politeness': 'हुक्म मत दो, पूछो: Could you…? · I’d like… · Would you mind…?',
  };
  en.rememberHi = REMEMBER_HI;
  Object.entries(REMEMBER_HI).forEach(([id, t]) => { const L = en.byId()[id]; if (L) L.hiRem = t; });
})(window.SD);
