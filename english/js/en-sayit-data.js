// Say it in English: sentences people often THINK in Hindi at work, with the natural English,
// the usual word-by-word translation that goes wrong, and why.
// Shape (SD.en.addData('sayit', [...])): { g: group id, h: Hindi, e: natural English, x?: literal / wrong English, w?: why (short) }
// Groups are listed in SAYIT_GROUPS (id → [emoji, English title, Hindi title]).
(function (SD) {
  'use strict';
  const en = SD.en;
  // sentence-level check: is one of your sentences (almost) one of the known word-by-word mistakes?
  // → [{ said, e, why }]. Both directions must match ≥ 80% so long sentences sharing a few words don’t trigger it.
  en.sayitMatch = (text) => {
    const items = (en.data.sayit || []).filter((x) => x.x);
    // whole sentences, and also each comma part (“Hi Sara, is my voice coming?” → “is my voice coming?”)
    const whole = String(text || '').split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
    const parts = new Set(whole.flatMap((s) => s.split(/,\s+/).map((p) => p.trim())).filter((p) => !whole.includes(p)));
    const sents = [...new Set([...whole, ...parts])].filter((s) => s.split(/\s+/).length >= 3);
    const out = [], seen = new Set();
    sents.forEach((s) => {
      let best = null;
      items.forEach((x) => {
        const sim = Math.min(en.diff(x.x, s).score, en.diff(s, x.x).score);
        const simE = Math.min(en.diff(x.e, s).score, en.diff(s, x.e).score); // already the natural version?
        if (sim >= (parts.has(s) ? 90 : 80) && sim > simE && (!best || sim > best.sim)) best = { sim, x }; // comma parts are short: stricter
      });
      if (best && !seen.has(best.x)) { seen.add(best.x); out.push({ said: s, e: best.x.e, why: best.x.w || '' }); }
    });
    return out;
  };
  en.SAYIT_GROUPS = {
    time: ['⏰', 'Time & delays', 'समय और देरी'],
    leave: ['🌴', 'Leave & availability', 'छुट्टी और उपलब्धता'],
    help: ['🙋', 'Help & questions', 'मदद और सवाल'],
    meet: ['🗣️', 'Meetings & calls', 'मीटिंग और कॉल'],
    status: ['📣', 'Status & updates', 'काम का स्टेटस'],
    problem: ['🩹', 'Mistakes & problems', 'ग़लती और समस्या'],
    opinion: ['🤝', 'Agreeing & disagreeing', 'सहमति और असहमति'],
    polite: ['🙏', 'Polite requests', 'विनम्र अनुरोध'],
    email: ['✉️', 'Emails & chat', 'ईमेल और चैट'],
    client: ['🤝', 'Clients & customers', 'क्लाइंट और ग्राहक'],
    tech: ['🧑‍💻', 'Code review & tech talk', 'कोड रिव्यू और टेक बातचीत'],
    interview: ['🎤', 'Interviews & career', 'इंटरव्यू और करियर'],
    social: ['☕', 'Small talk with colleagues', 'सहकर्मियों से हल्की बातचीत'],
  };
  en.addData('sayit', [
    // ---------------- time & delays ----------------
    { g: 'time', h: 'मुझे थोड़ा और समय चाहिए।', e: 'I need a bit more time.', w: '“a bit more” sounds softer than “more”.' },
    { g: 'time', h: 'मैं पाँच मिनट में आता हूँ।', e: 'I’ll be there in five minutes.', x: 'I am coming in five minutes.', w: 'Use “I’ll be there in…” for a short promise.' },
    { g: 'time', h: 'मीटिंग कल तक टाल दें?', e: 'Can we push the meeting to tomorrow?', x: 'Can we prepone/postpone meeting till tomorrow?', w: '“push (back) to” + day. Don’t forget “the”.' },
    { g: 'time', h: 'मीटिंग पहले कर सकते हैं?', e: 'Can we bring the meeting forward?', x: 'Can we prepone the meeting?', w: '“Prepone” is only used in India. Say “bring forward”.' },
    { g: 'time', h: 'मुझे देर हो जाएगी, माफ़ कीजिए।', e: 'Sorry, I’m running a few minutes late.', x: 'Sorry, I will be getting late.', w: '“running late” is the natural phrase.' },
    { g: 'time', h: 'यह काम शुक्रवार तक हो जाएगा।', e: 'This will be done by Friday.', x: 'This will be done till Friday.', w: '“by” = not later than. “till” = all the time up to.' },
    { g: 'time', h: 'मैं दो साल से यहाँ काम कर रहा हूँ।', e: 'I’ve been working here for two years.', x: 'I am working here since two years.', w: 'Still true now → present perfect. “for” + a length of time.' },
    { g: 'time', h: 'डेडलाइन निकल गई।', e: 'We missed the deadline.', x: 'Deadline is crossed.', w: 'We “miss” or “meet” a deadline.' },
    { g: 'time', h: 'जैसे ही यह हो जाएगा, मैं बताऊँगा।', e: 'I’ll let you know as soon as it’s done.', x: 'As soon as it will be done, I will tell you.', w: 'After “as soon as”, use the present — not “will”.' },
    // ---------------- leave & availability ----------------
    { g: 'leave', h: 'मैं कल छुट्टी पर रहूँगा।', e: 'I’ll be on leave tomorrow.', x: 'I will be in leave tomorrow.', w: 'The phrase is “on leave”.' },
    { g: 'leave', h: 'आज मेरी तबीयत ठीक नहीं है।', e: 'I’m not feeling well today.', x: 'My health is not good today.', w: '“I’m not feeling well” is the usual phrase.' },
    { g: 'leave', h: 'मैं आज घर से काम करूँगा।', e: 'I’ll be working from home today.', x: 'I will do work from home today.', w: '“work from home” — no “do”.' },
    { g: 'leave', h: 'मैं शहर से बाहर हूँ।', e: 'I’m travelling / I’m away this week.', x: 'I am out of station.', w: '“Out of station” is Indian English.' },
    { g: 'leave', h: 'मैं 3 बजे के बाद ख़ाली हूँ।', e: 'I’m free after 3.', x: 'I am free after 3 o’clock onwards.', w: 'Short is better: “after 3” or “from 3 onwards”.' },
    { g: 'leave', h: 'मैं अभी एक कॉल पर हूँ।', e: 'I’m on a call right now.', x: 'I am in a call right now.', w: 'We are “on” a call.' },
    { g: 'leave', h: 'मैं जल्दी निकलूँगा आज।', e: 'I need to leave early today.', x: 'I will leave early today itself.', w: 'Drop “itself” — it isn’t needed in English.' },
    { g: 'leave', h: 'मेरे पीछे से सारा मेरे काम देखेगी।', e: 'Sara will cover for me while I’m away.', x: 'In my absence Sara will look my work.', w: '“cover for someone” = do their work while they are away.' },
    // ---------------- help & questions ----------------
    { g: 'help', h: 'मुझे एक शंका है।', e: 'I have a question.', x: 'I have a doubt.', w: 'Internationally, “doubt” means you don’t believe something.' },
    { g: 'help', h: 'क्या आप मेरी मदद कर सकते हैं?', e: 'Could you help me with something?', x: 'Can you do one help for me?', w: '“help” is not countable. Ask “Could you help me…?”' },
    { g: 'help', h: 'मुझे समझ नहीं आया।', e: 'Sorry, I didn’t understand.', x: 'I didn’t get understand.', w: 'Simple past + base form: “didn’t understand”.' },
    { g: 'help', h: 'क्या आप फिर से बता सकते हैं?', e: 'Could you say that again, please?', x: 'Can you repeat again?', w: '“repeat” already means “again”.' },
    { g: 'help', h: 'मुझे यह समझाइए।', e: 'Could you explain this to me?', x: 'Please explain me this.', w: 'explain something TO someone.' },
    { g: 'help', h: 'इसका मतलब क्या है?', e: 'What does this mean?', w: 'Both are OK, but “What does this mean?” is more natural.' },
    { g: 'help', h: 'मैंने यह पहले से कोशिश की है।', e: 'I’ve already tried this.', x: 'I already tried this before itself.', w: 'Present perfect + “already”.' },
    { g: 'help', h: 'मैं इसकी जाँच करके बताता हूँ।', e: 'Let me check and get back to you.', x: 'I will check and revert.', w: '“revert” means “go back”. Say “get back to you”.' },
    // ---------------- meetings & calls ----------------
    { g: 'meet', h: 'क्या मेरी आवाज़ आ रही है?', e: 'Can you hear me?', x: 'Is my voice coming?', w: 'English asks about the listener: “Can you hear me?”' },
    { g: 'meet', h: 'आपकी आवाज़ कट रही है।', e: 'You’re breaking up.', x: 'Your voice is cutting.', w: 'Fixed call phrase: “You’re breaking up.”' },
    { g: 'meet', h: 'आप म्यूट पर हैं।', e: 'You’re on mute.', x: 'You are in mute.', w: 'We are “on” mute.' },
    { g: 'meet', h: 'क्या मैं कुछ जोड़ सकता हूँ?', e: 'Can I just add something?', x: 'Can I add one point here?', w: '“Can I just add something?” is polite and natural.' },
    { g: 'meet', h: 'इस पर बाद में अलग से बात करते हैं।', e: 'Let’s take this offline.', x: 'Let us discuss about this separately later.', w: 'No “about” after “discuss”. “take it offline” is common.' },
    { g: 'meet', h: 'चलिए शुरू करते हैं।', e: 'Shall we get started?', x: 'Let’s start the meeting now itself.', w: '“Shall we get started?” is the standard opener.' },
    { g: 'meet', h: 'संक्षेप में कहूँ तो…', e: 'So, just to sum up…', x: 'So in short summary…', w: '“to sum up” or “in short”.' },
    { g: 'meet', h: 'मैं स्क्रीन शेयर करता हूँ।', e: 'Let me share my screen.', x: 'I am sharing my screen, see.', w: '“Let me…” announces what you will do.' },
    { g: 'meet', h: 'हम सब एक ही बात समझ रहे हैं न?', e: 'Are we all on the same page?', x: 'Are we all understanding the same thing?', w: '“on the same page” = we agree / understand the same.' },
    // ---------------- status & updates ----------------
    { g: 'status', h: 'काम चल रहा है।', e: 'I’m working on it.', x: 'Work is going on.', w: '“I’m working on it” is short and clear.' },
    { g: 'status', h: 'काम पूरा हो गया है।', e: 'It’s done. / I’ve finished it.', x: 'Work is completed from my side.', w: 'Shorter is clearer.' },
    { g: 'status', h: 'मैं किसी और की वजह से अटका हूँ।', e: 'I’m blocked by the API team.', x: 'I am stuck due to other team.', w: '“blocked by” + who. Add “the”.' },
    { g: 'status', h: 'मैंने फ़ाइल भेज दी है।', e: 'I’ve sent you the file.', x: 'I have sent the file yesterday.', w: 'With “yesterday”, use past simple: “I sent it yesterday”.' },
    { g: 'status', h: 'फ़ाइल साथ में लगी है।', e: 'I’ve attached the file.', x: 'PFA the file.', w: '“PFA” is not widely known. “I’ve attached…” is friendly.' },
    { g: 'status', h: 'मैं आपको अपडेट देता रहूँगा।', e: 'I’ll keep you posted.', x: 'I will keep you updated about the same.', w: '“the same” as a pronoun sounds old. “I’ll keep you posted.”' },
    { g: 'status', h: 'अब तक कोई समस्या नहीं आई।', e: 'So far, there haven’t been any problems.', x: 'Till now no problem came.', w: '“so far” + present perfect.' },
    { g: 'status', h: 'सर्वर सुबह 10 बजे डाउन हो गया था।', e: 'The server went down at 10 a.m.', x: 'Server has gone down at 10 a.m.', w: 'Exact past time → past simple. Add “the”.' },
    // ---------------- mistakes & problems ----------------
    { g: 'problem', h: 'ग़लती मेरी थी।', e: 'That was my mistake.', x: 'Mistake was from my side.', w: '“my mistake” is simple and honest.' },
    { g: 'problem', h: 'मैं इसे अभी ठीक करता हूँ।', e: 'I’ll fix it right away.', x: 'I am doing the needful.', w: '“Do the needful” is unclear. Say what you will do.' },
    { g: 'problem', h: 'हमें एक समस्या है।', e: 'We have a problem.', x: 'We are having problem.', w: '“a problem” needs “a”. “have”, not “are having”.' },
    { g: 'problem', h: 'यह फिर से न हो, इसके लिए…', e: 'To make sure this doesn’t happen again, …', x: 'So that this will not repeat again, …', w: '“repeat again” repeats itself.' },
    { g: 'problem', h: 'असुविधा के लिए खेद है।', e: 'Sorry for the inconvenience.', w: 'Both are OK; “inconvenience” is the usual work word.' },
    { g: 'problem', h: 'मैं इसकी जाँच कर रहा हूँ।', e: 'I’m looking into it.', x: 'I am checking on this issue.', w: '“look into” = investigate.' },
    { g: 'problem', h: 'बिल्ड फ़ेल हो गया क्योंकि टेस्ट टूटे थे।', e: 'The build failed because some tests were broken.', x: 'Build got failed due to tests were broken.', w: '“failed”, not “got failed”. “due to” + noun, “because” + sentence.' },
    // ---------------- agreeing & disagreeing ----------------
    { g: 'opinion', h: 'मैं सहमत हूँ।', e: 'I agree.', x: 'I am agree.', w: '“agree” is a verb. No “am”.' },
    { g: 'opinion', h: 'मैं पूरी तरह सहमत नहीं हूँ।', e: 'I’m not sure I agree.', x: 'I am not agree with you.', w: 'Soft and correct: “I’m not sure I agree.”' },
    { g: 'opinion', h: 'मेरे हिसाब से…', e: 'In my opinion, …', x: 'According to me, …', w: '“According to” is for other people or sources.' },
    { g: 'opinion', h: 'आपकी बात सही है, लेकिन…', e: 'That’s a fair point, but…', x: 'You are right but you are wrong also.', w: 'Accept first, then add your view.' },
    { g: 'opinion', h: 'क्या हमने दूसरा तरीक़ा सोचा है?', e: 'Have we thought about another option?', x: 'Did we think other way?', w: 'Present perfect for “up to now”.' },
    { g: 'opinion', h: 'मुझे टाइमलाइन की चिंता है।', e: 'My only concern is the timeline.', x: 'I have a tension about timeline.', w: '“tension” in this sense is Indian English. Say “concern”.' },
    { g: 'opinion', h: 'बिलकुल!', e: 'Exactly! / Absolutely!', x: 'Exactly same!', w: 'One word is enough.' },
    // ---------------- polite requests ----------------
    { g: 'polite', h: 'कृपया यह फ़ाइल भेज दीजिए।', e: 'Could you send me the file, please?', x: 'Kindly send the file.', w: '“Kindly” can sound old-fashioned or demanding.' },
    { g: 'polite', h: 'जल्दी जवाब दीजिए।', e: 'Could you reply by 3 p.m. today?', x: 'Please revert ASAP.', w: 'Give a time instead of “ASAP”. Don’t use “revert”.' },
    { g: 'polite', h: 'क्या आप यह देख सकते हैं?', e: 'Could you take a look at this?', x: 'Can you see this once?', w: '“once” at the end is Indian English. Say “take a look”.' },
    { g: 'polite', h: 'मुझे आपकी मंज़ूरी चाहिए।', e: 'Could I get your approval on this?', x: 'I want your approval.', w: '“I want” sounds direct. Ask with “Could I…?”' },
    { g: 'polite', h: 'अगर संभव हो तो…', e: 'If possible, …', x: 'If it is possible for you means…', w: 'Short: “If possible, …”' },
    { g: 'polite', h: 'आपका बहुत धन्यवाद।', e: 'Thanks a lot — I really appreciate it.', x: 'Thanks in advance.', w: '“Thanks in advance” can feel like they have no choice.' },
    { g: 'polite', h: 'आपको परेशान करने के लिए माफ़ी।', e: 'Sorry to bother you, but…', x: 'Sorry for disturbing.', w: '“Sorry to bother you” is the natural phrase.' },
    { g: 'polite', h: 'जब आपके पास समय हो।', e: 'Whenever you have a moment.', x: 'When you are free, then only.', w: '“then only” is Indian English.' },
    // ---------------- emails & chat ----------------
    { g: 'email', h: 'आशा है आप ठीक होंगे।', e: 'I hope you’re well.', x: 'Hope you are doing good.', w: '“doing well” is grammar-correct; “I hope you’re well” is the usual opener.' },
    { g: 'email', h: 'मैं यह ईमेल इसलिए लिख रहा हूँ क्योंकि…', e: 'I’m writing about…', x: 'This mail is to inform you that…', w: 'Say the topic directly. “email”, not “mail”.' },
    { g: 'email', h: 'पिछले ईमेल के बारे में याद दिला रहा हूँ।', e: 'Just following up on my last email.', x: 'Gentle reminder on the below mail.', w: '“Just following up…” is friendly and common.' },
    { g: 'email', h: 'नीचे दी गई जानकारी देखिए।', e: 'Please see the details below.', x: 'Please find below details.', w: 'Add “the”: “the details below”.' },
    { g: 'email', h: 'किसी भी सवाल के लिए बताइए।', e: 'Let me know if you have any questions.', x: 'Revert for any queries.', w: '“revert” = go back. “Let me know…” is natural.' },
    { g: 'email', h: 'मैंने सारा को CC में रखा है।', e: 'I’ve copied in Sara.', x: 'I have kept Sara in CC.', w: 'We “copy someone in” or “cc someone”.' },
    { g: 'email', h: 'कृपया सबको जवाब में रखें।', e: 'Please reply all.', x: 'Please keep everyone in loop while replying.', w: '“reply all” is the fixed phrase.' },
    { g: 'email', h: 'इसे ऊपर ले आ रहा हूँ (थ्रेड में)।', e: 'Bumping this up.', x: 'Bringing this mail on top.', w: '“bump (this) up” = raise a thread again in chat or email.' },
    { g: 'email', h: 'सादर / धन्यवाद (ईमेल के अंत में)', e: 'Best regards, / Thanks,', x: 'Thanks and regards.', w: 'Pick one: “Best regards” or “Thanks”.' },
    { g: 'email', h: 'देर से जवाब के लिए माफ़ी।', e: 'Sorry for the late reply.', x: 'Sorry for the delay in revert.', w: '“revert” is not a noun for “reply”.' },
    { g: 'email', h: 'ग़लती से भेज दिया, कृपया नज़रअंदाज़ करें।', e: 'Sorry, please ignore my last message — sent by mistake.', x: 'Please ignore, sent wrongly.', w: '“by mistake” is the natural phrase.' },
    { g: 'email', h: 'मैं आपको व्हाट्सऐप पर मैसेज करता हूँ।', e: 'I’ll message you on WhatsApp.', w: 'Both are heard, but “message you on…” is clearer at work.' },
    { g: 'email', h: 'मेरा मैसेज देखा?', e: 'Did you get a chance to see my message?', x: 'Did you see my message or not?', w: '“or not” sounds impatient. “Did you get a chance to…” is soft.' },
    { g: 'email', h: 'यह थ्रेड में जवाब दीजिए।', e: 'Could you reply in the thread?', x: 'Please reply in thread only.', w: 'Add “the”; drop “only”.' },
    { g: 'email', h: 'सिर्फ़ आपकी जानकारी के लिए।', e: 'Just for your information. / FYI.', x: 'For your kind information.', w: '“kind information” is old-fashioned.' },
    { g: 'email', h: 'मैं आज ऑफ़लाइन रहूँगा।', e: 'I’ll be offline today.', x: 'I will not be available in office today.', w: 'Short and clear: “I’ll be offline today.”' },
    // ---------------- clients & customers ----------------
    { g: 'client', h: 'हम इस पर काम कर रहे हैं।', e: 'We’re working on it.', x: 'We are doing the needful.', w: 'Say what you are doing.' },
    { g: 'client', h: 'आपकी परेशानी के लिए माफ़ी।', e: 'I’m sorry for the trouble this has caused.', w: 'Both work; a personal “I’m sorry” sounds warmer.' },
    { g: 'client', h: 'मैं आपकी बात समझता हूँ।', e: 'I understand how frustrating this is.', x: 'I am understanding your problem.', w: '“understand” takes no -ing.' },
    { g: 'client', h: 'हम आपको कल तक अपडेट देंगे।', e: 'We’ll update you by tomorrow.', x: 'We will update you till tomorrow.', w: '“by” = not later than.' },
    { g: 'client', h: 'यह हमारी तरफ़ से ग़लती थी।', e: 'That was a mistake on our side.', x: 'Mistake happened from our end.', w: '“on our side” / “on our end”.' },
    { g: 'client', h: 'क्या आप एक स्क्रीनशॉट भेज सकते हैं?', e: 'Could you send us a screenshot?', x: 'Can you share screenshot?', w: 'Add “a”. “Could you” is more polite.' },
    { g: 'client', h: 'क्या आपको कोई और मदद चाहिए?', e: 'Is there anything else I can help with?', x: 'Any other help you need?', w: 'A full question sounds more professional.' },
    { g: 'client', h: 'हम इसे प्राथमिकता से देख रहे हैं।', e: 'We’re treating this as a priority.', x: 'We are looking this on priority basis.', w: '“on priority basis” is Indian English. “as a priority”.' },
    { g: 'client', h: 'यह हमारे दायरे से बाहर है।', e: 'That’s outside the scope of this project.', x: 'This is not in our scope of work.', w: '“outside the scope” is the common phrase.' },
    { g: 'client', h: 'हम आपकी शिकायत की जाँच कर रहे हैं।', e: 'We’re looking into your complaint.', x: 'We are checking your complain.', w: 'The noun is “complaint” (with t). “look into” = investigate.' },
    { g: 'client', h: 'आपके धैर्य के लिए धन्यवाद।', e: 'Thank you for your patience.', x: 'Thanks for bearing with us so far.', w: '“Thank you for your patience” is the standard line.' },
    { g: 'client', h: 'क्या यह समाधान आपके लिए ठीक है?', e: 'Does this solution work for you?', x: 'Is this solution okay for you or not?', w: '“Does this work for you?” is natural.' },
    { g: 'client', h: 'मैं आपको सही व्यक्ति से जोड़ता हूँ।', e: 'Let me put you in touch with the right person.', x: 'I will connect you to concerned person.', w: '“the concerned person” is Indian English. “the right person”.' },
    { g: 'client', h: 'कॉन्ट्रैक्ट में यह शामिल नहीं है।', e: 'This isn’t included in the contract.', x: 'This is not covered under contract.', w: 'Add “the”.' },
    // ---------------- code review & tech talk ----------------
    { g: 'tech', h: 'मैंने PR खोला है, रिव्यू कर दीजिए।', e: 'I’ve opened a PR — could you review it?', x: 'I raised PR, please review the same.', w: 'Add “a”; “the same” as a pronoun sounds old.' },
    { g: 'tech', h: 'यह मेरे सिस्टम पर चल रहा है।', e: 'It works on my machine.', x: 'It is running in my system.', w: '“works on my machine” is the usual phrase.' },
    { g: 'tech', h: 'बिल्ड फ़ेल हो रहा है।', e: 'The build is failing.', x: 'Build is getting failed.', w: 'No “getting”. Add “the”.' },
    { g: 'tech', h: 'मैं यह बग दोबारा पैदा नहीं कर पा रहा।', e: 'I can’t reproduce the bug.', w: 'Both are understood; “reproduce” is the common word.' },
    { g: 'tech', h: 'छोटा सा सुझाव है, ज़रूरी नहीं।', e: 'Nit: this could be shorter. Not blocking.', x: 'Small suggestion, you may ignore.', w: '“nit” and “not blocking” are code-review words.' },
    { g: 'tech', h: 'अच्छा पकड़ा!', e: 'Good catch!', x: 'Nice finding!', w: '“Good catch” = thanks for spotting a mistake.' },
    { g: 'tech', h: 'मैंने कमेंट्स के हिसाब से बदलाव कर दिए।', e: 'I’ve addressed the comments.', x: 'I have done the changes as per comments.', w: '“address comments”; “as per” sounds stiff.' },
    { g: 'tech', h: 'प्रोडक्शन में डिप्लॉय कर दिया।', e: 'It’s been deployed to production.', x: 'Deployed in prod.', w: 'Full sentence in updates. “deploy TO production”.' },
    { g: 'tech', h: 'हमें इसे वापस लेना होगा।', e: 'We need to roll it back.', x: 'We have to revert back this.', w: '“roll back” or “revert” — never “revert back”.' },
    { g: 'tech', h: 'सर्वर बीच-बीच में डाउन हो रहा है।', e: 'The server keeps going down intermittently.', x: 'Server is going down in between.', w: '“intermittently” or “on and off”.' },
    { g: 'tech', h: 'लॉग्स देखो, उनमें एरर है।', e: 'Check the logs — there’s an error.', x: 'See logs, error is coming.', w: 'Errors don’t “come”. “There’s an error” / “I get an error”.' },
    { g: 'tech', h: 'मुझे इसके लिए एक्सेस चाहिए।', e: 'I need access to this.', x: 'I need access for this.', w: 'access TO something.' },
    { g: 'tech', h: 'यह जुगाड़ है, बाद में ठीक करेंगे।', e: 'It’s a workaround for now — we’ll fix it properly later.', x: 'This is a jugaad fix.', w: '“workaround” or “quick fix” for international colleagues.' },
    { g: 'tech', h: 'इसमें कितना समय लगेगा?', e: 'How long will this take?', x: 'How much time it will take?', w: 'Question order: will + subject + verb.' },
    { g: 'tech', h: 'मैं इसे एक घंटे में देख लूँगा।', e: 'I’ll take a look within the hour.', x: 'I will see it in one hour.', w: '“take a look” sounds natural.' },
    { g: 'tech', h: 'क्या आपने कैश साफ़ किया?', e: 'Have you tried clearing the cache?', x: 'Did you clear cache?', w: '“Have you tried…?” is helpful, not accusing.' },
    // ---------------- interviews & career ----------------
    { g: 'interview', h: 'मेरे पास पाँच साल का अनुभव है।', e: 'I have five years of experience.', x: 'I am having five years experience.', w: '“have”, not “am having”; add “of”.' },
    { g: 'interview', h: 'मैं इस कंपनी में क्यों आना चाहता हूँ…', e: 'I’d like to join because…', x: 'I want to join this company since…', w: '“I’d like to” is polite; “because” for reasons.' },
    { g: 'interview', h: 'मैंने इस प्रोजेक्ट को लीड किया।', e: 'I led this project.', x: 'I have leaded this project.', w: 'Past of “lead” is “led”.' },
    { g: 'interview', h: 'मेरी कमज़ोरी यह है कि…', e: 'One area I’m working on is…', x: 'My weakness is I am perfectionist.', w: 'Frame it as growth, and add “a”: “a perfectionist”.' },
    { g: 'interview', h: 'मैंने बिल्ड का समय आधा कर दिया।', e: 'I cut the build time in half.', x: 'I reduced build time to half.', w: '“cut … in half” is the natural phrase. Add “the”.' },
    { g: 'interview', h: 'मैं अभी नोटिस पीरियड पर हूँ।', e: 'I’m currently serving my notice period.', x: 'I am in notice period now.', w: 'We “serve” a notice period.' },
    { g: 'interview', h: 'मेरी तनख़्वाह की उम्मीद…', e: 'My salary expectation is around…', x: 'My expected CTC is…', w: '“CTC” is mainly used in India.' },
    { g: 'interview', h: 'क्या मैं एक सवाल पूछ सकता हूँ?', e: 'Could I ask you a question?', x: 'Can I ask one question?', w: '“a question” — “one” stresses the number.' },
    { g: 'interview', h: 'मैंने 2019 में ग्रेजुएशन किया।', e: 'I graduated in 2019.', x: 'I passed out in 2019.', w: '“pass out” means “faint”.' },
    { g: 'interview', h: 'मुझे प्रमोशन मिला।', e: 'I was promoted.', x: 'I got promotion.', w: '“I was promoted” or “I got a promotion”.' },
    { g: 'interview', h: 'टीम में मेरी भूमिका क्या होगी?', e: 'What would my role in the team be?', x: 'What will be my role in team?', w: 'Add “the”; “would” is more polite.' },
    { g: 'interview', h: 'मुझे सोचने के लिए एक सेकंड चाहिए।', e: 'That’s a good question — let me think for a second.', x: 'Wait, I am thinking.', w: 'Buy time politely.' },
    // ---------------- small talk with colleagues ----------------
    { g: 'social', h: 'वीकेंड कैसा रहा?', e: 'How was your weekend?', x: 'How was weekend?', w: 'Add “your”.' },
    { g: 'social', h: 'आप कहाँ से हैं?', e: 'Where are you from?', x: 'From where are you?', w: 'The preposition goes at the end.' },
    { g: 'social', h: 'मैं ठीक हूँ, आप बताइए?', e: 'I’m good, thanks. How about you?', x: 'I am fine. What about you tell?', w: '“How about you?” returns the question.' },
    { g: 'social', h: 'लंच पर चलें?', e: 'Shall we grab lunch?', x: 'Shall we go for having lunch?', w: '“grab lunch” is relaxed and natural.' },
    { g: 'social', h: 'आज बहुत गर्मी है।', e: 'It’s really hot today.', x: 'Today is very hot.', w: 'Weather starts with “It’s…”.' },
    { g: 'social', h: 'आपसे मिलकर अच्छा लगा।', e: 'It was nice meeting you.', w: '“Nice to meet you” at the start; “Nice meeting you” at the end.' },
    { g: 'social', h: 'बधाई हो!', e: 'Congratulations!', x: 'Congrats on your promotion party!', w: 'Simple: “Congratulations!” or “Well done!”' },
    { g: 'social', h: 'छुट्टियाँ कैसी रहीं?', e: 'How was your holiday?', x: 'How were holidays?', w: '“your holiday” (UK) / “your vacation” (US).' },
    { g: 'social', h: 'मैं आज ऑफ़िस नहीं आ रहा।', e: 'I’m not coming into the office today.', x: 'I am not coming to office today.', w: 'Add “the”: “the office”.' },
    { g: 'social', h: 'आपका नाम फिर से बताइए?', e: 'Sorry, what was your name again?', x: 'What is your good name?', w: '“good name” sounds unusual internationally.' },
    { g: 'social', h: 'अपना ख़याल रखना।', e: 'Take care!', x: 'Take care of yourself and your health.', w: 'Short “Take care!” is enough.' },
    { g: 'social', h: 'मुझे यहाँ अभी नया-नया है।', e: 'I’m still new here.', x: 'I am new here only.', w: 'Drop “only”; “still new” sounds natural.' },
  ]);
})(window.SD);
