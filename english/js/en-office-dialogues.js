// Office conversation simulators: asking for leave, pushing back on a deadline, a client complaint,
// a 1:1 with your manager, asking a colleague for help, and a production incident call.
// Option: [your reply, next node, score 0 awkward | 1 OK | 2 natural, feedback]
(function (SD) {
  'use strict';
  SD.en.addData('dialogues', [
    {
      id: 'ask-leave', e: '🌴', title: 'Asking your manager for leave', who: 'Sara (manager)',
      setting: 'You want three days off next month. You catch your manager, Sara, after the stand-up.',
      nodes: {
        start: { npc: 'Hi! You wanted a quick chat?', opts: [
          ['Yes, thanks. I’d like to take three days off next month, from the 12th to the 14th. Would that be OK?', 'dates', 2, 'Perfect: a polite request (“I’d like to…”), exact dates, and a question.'],
          ['I want leave next month.', 'vague', 0, '“I want” sounds demanding, and there are no dates. Try “I’d like to take…”.'],
          ['Yes. I am planning to apply a leave for three days.', 'dates_ok', 1, 'Understandable, but say “apply for leave” or “take three days off” — and give the dates.'],
        ] },
        vague: { npc: 'Okay… which dates are you thinking of?', opts: [
          ['Sorry, I should have said — the 12th to the 14th of next month.', 'dates', 2, 'Good recovery: a short apology and exact dates.'],
          ['Next month only.', 'dates', 0, 'Still vague. Managers need exact dates to plan.'],
        ] },
        dates_ok: { npc: 'Sure — which dates exactly?', opts: [
          ['From the 12th to the 14th.', 'dates', 2, 'Clear and simple.'],
          ['Some days in mid of month.', 'dates', 0, 'Vague — and it’s “in the middle of the month”.'],
        ] },
        dates: { npc: 'Let me check… that’s the week of the client demo. Who would cover your tasks?', opts: [
          ['I’ve thought about that. I’ll finish the demo slides before I go, and Raj has agreed to cover the rest.', 'approve', 2, 'Excellent — you solved the problem before she had to ask.'],
          ['I can hand over my tasks to Raj before I leave, if that works for you.', 'approve', 1, 'Good. Even better if you’ve already checked with Raj.'],
          ['Somebody can do it, no?', 'worry', 0, 'Sounds careless. Show you have a handover plan.'],
        ] },
        worry: { npc: 'Hmm, it’s a busy week. I’d need a proper handover before I can say yes.', opts: [
          ['Of course. I’ll write a handover note and check with Raj today, then get back to you.', 'approve', 2, 'Good: you accepted the concern and committed to an action.'],
          ['Okay, fine.', 'end_meh', 0, 'Too short — you missed the chance to reassure her.'],
        ] },
        approve: { npc: 'Great, that works. Please book it in the HR system and I’ll approve it.', opts: [
          ['Will do. Thanks, Sara — I really appreciate it.', 'end_good', 2, 'Warm and professional.'],
          ['Ok. Approve fast please.', 'end_meh', 0, 'Sounds pushy. Just say thank you.'],
        ] },
        end_good: { npc: 'No problem. Enjoy your break!', end: 'Perfect: a polite request, exact dates, a handover plan and a thank-you.' },
        end_meh: { npc: 'Sure. Let’s talk about it again later.', end: 'You got through it, but phrases like “I’d like to…”, “Would that be OK?” and “I really appreciate it” would make a much better impression.' },
      },
    },
    {
      id: 'push-deadline', e: '⏳', title: 'Pushing back on an unrealistic deadline', who: 'Daniel (project manager)',
      setting: 'Daniel wants a new export feature by Friday. You think it needs about two weeks.',
      nodes: {
        start: { npc: 'Hi! The client wants the export feature by Friday. Can you make that happen?', opts: [
          ['Friday is going to be tight. Can I take ten minutes to look at the scope and come back to you with a realistic date?', 'check', 2, 'Great: you didn’t say yes too fast — you asked for time to estimate.'],
          ['Yes, no problem.', 'trap', 0, 'Saying yes to an impossible deadline creates bigger problems later.'],
          ['Not possible.', 'blunt', 0, 'Too blunt. Explain why and offer options.'],
        ] },
        trap: { npc: 'Great! I’ll tell the client it’s confirmed.', opts: [
          ['Actually, sorry — before you do, let me double-check the scope. I’m worried it’s more than a few days’ work.', 'check', 2, 'Good recovery with “Actually” — much better now than on Friday.'],
          ['Okay.', 'end_bad', 0, 'You’ve now promised something you can’t deliver.'],
        ] },
        blunt: { npc: 'Oh. Why not?', opts: [
          ['Sorry, what I mean is that it’s very tight. The full feature is about two weeks of work, but I could do a smaller version by Friday.', 'options', 2, 'Good recovery: explain with numbers and offer an alternative.'],
          ['Because it is too much work.', 'options', 1, 'True, but give an estimate and an option.'],
        ] },
        check: { npc: 'Sure. So what do you think?', opts: [
          ['The full feature needs about two weeks. However, I could deliver CSV export by Friday and Excel the week after. Would that work for the client?', 'options', 2, 'Excellent: estimate + “however” + an alternative + a question.'],
          ['It needs two weeks, so I cannot do Friday.', 'options', 1, 'Clear, but say what you CAN deliver by Friday.'],
        ] },
        options: { npc: 'Hmm, CSV first could work. But what if they insist on everything by Friday?', opts: [
          ['In that case, we’d need another developer, or we’d have to drop the reports page for now. I’m happy to join the call and explain.', 'end_good', 2, 'Excellent: clear trade-offs and an offer to help.'],
          ['Then I will try my best and work on the weekend.', 'end_meh', 0, 'Promising weekend work hides the real problem. Talk about trade-offs: scope, time or people.'],
          ['Then they will be disappointed.', 'end_meh', 0, 'Unhelpful. Give options.'],
        ] },
        end_good: { npc: 'Perfect — that gives me something concrete to take back to them. Thanks!', end: 'Excellent pushback: honest, specific, with “however” and real options.' },
        end_meh: { npc: 'Okay… let me think about how to tell them.', end: 'The deadline is still unrealistic. Next time: estimate, explain, and offer options (less scope, more time or more people).' },
        end_bad: { npc: 'Brilliant, thanks!', end: 'You agreed to a deadline you can’t meet. Practise: “Friday is going to be tight — can I check the scope first?”' },
      },
    },
    {
      id: 'client-complaint', e: '📞', title: 'Handling a client complaint', who: 'Grace Lee (client)',
      setting: 'An unhappy client calls: her team’s reports haven’t loaded for two days.',
      nodes: {
        start: { npc: 'Hello, this is Grace Lee from Northwind. Our reports haven’t loaded for two days, and my team can’t do their work.', opts: [
          ['I’m really sorry to hear that, Ms Lee. I understand how frustrating that must be. Could you tell me which reports are affected?', 'details', 2, 'Perfect: apology, empathy, then a question.'],
          ['Ok, what is the problem exactly?', 'details', 1, 'Fine, but start with an apology and some empathy.'],
          ['It’s probably your internet connection.', 'angry', 0, 'Never blame the client first.'],
        ] },
        angry: { npc: 'Excuse me? Our internet is fine. Everything else works.', opts: [
          ['You’re right, I’m sorry — that wasn’t fair. Let me look into it straight away. Which reports are affected?', 'details', 2, 'Good recovery: admit it and refocus on helping.'],
          ['Then maybe it’s your browser.', 'end_bad', 0, 'Still blaming the client.'],
        ] },
        details: { npc: 'The monthly sales reports. They just show a loading spinner.', opts: [
          ['Thank you. I’m going to log this as urgent right now and ask our engineers to look at it. I’ll update you within an hour.', 'update', 2, 'Clear action and a time for the next update.'],
          ['We will check and revert.', 'vague', 0, '“Revert” confuses international clients, and there’s no time frame.'],
        ] },
        vague: { npc: 'Revert? When exactly will I hear from you?', opts: [
          ['Sorry, I mean I’ll call you back within an hour with an update.', 'update', 2, 'Clear and specific.'],
          ['Soon.', 'end_bad', 0, 'An angry client needs a time, not “soon”.'],
        ] },
        update: { npc: '(An hour later) So, do you have any news?', opts: [
          ['Yes. The problem was caused by a database update last night. We’ve fixed it, so the reports are loading again. To make up for the trouble, we’ll extend your support plan by a month.', 'end_good', 2, 'Cause + fix + result + a goodwill gesture.'],
          ['Yes, it is working now.', 'end_meh', 1, 'Good news, but explain the cause and how you’ll prevent it.'],
        ] },
        end_good: { npc: 'Thank you — I really appreciate how quickly you handled this.', end: 'Excellent complaint handling: empathy, ownership, a time frame and a clear explanation.' },
        end_meh: { npc: 'Okay, thanks. I hope it doesn’t happen again.', end: 'Solved, but the client still feels unsure. Explain the cause and what you’ll do to prevent it.' },
        end_bad: { npc: 'I’d like to speak to your manager, please.', end: 'The client escalated. Lead with empathy, never blame, and always give a time frame.' },
      },
    },
    {
      id: 'manager-feedback', e: '🧑‍💼', title: 'A 1:1 with your manager', who: 'Ahmed (manager)',
      setting: 'Your monthly one-to-one. You want feedback — and to talk about your growth.',
      nodes: {
        start: { npc: 'So, anything you’d like to talk about today?', opts: [
          ['Yes, actually. I’d love to get your feedback on the last project — what went well and what I could do better.', 'feedback', 2, 'Great: you came with a topic and asked for honest feedback.'],
          ['No, everything is fine.', 'nothing', 0, 'A 1:1 is YOUR time — come with a topic.'],
          ['I want a promotion.', 'promo', 0, 'Too direct. Ask about the path instead.'],
        ] },
        nothing: { npc: 'Okay. How about your goals for this year?', opts: [
          ['Good question. I’d like to grow into a tech lead role in the next year or two. What would I need to work on?', 'growth', 2, 'Clear goal + a question about the path.'],
          ['Same as last year.', 'end_meh', 0, 'A missed opportunity.'],
        ] },
        promo: { npc: 'I see. What makes you feel ready?', opts: [
          ['Sorry, let me put that better. I’d like to grow into a senior role, and I’d love to understand what you’d need to see from me to get there.', 'growth', 2, 'Great reframing — curious, not demanding.'],
          ['Because I work very hard.', 'defend', 0, 'Hard work alone isn’t an argument. Talk about impact.'],
        ] },
        feedback: { npc: 'Sure. Your code quality was great. That said, you could share updates more often — sometimes I wasn’t sure where things stood.', opts: [
          ['That’s fair, thanks. Going forward, I’ll post a short update in the channel every afternoon. Would that help?', 'growth', 2, 'Accept + a concrete change + check with him.'],
          ['Okay.', 'growth', 1, 'Fine, but show what you’ll change.'],
          ['But I was very busy.', 'defend', 0, 'Sounds defensive. Thank him first, then respond.'],
        ] },
        defend: { npc: 'I understand, but it still affects the team.', opts: [
          ['You’re right. Thanks for pointing it out — I’ll share updates more regularly from now on.', 'growth', 2, 'Good recovery.'],
          ['Ok.', 'end_meh', 0, 'The conversation went cold.'],
        ] },
        growth: { npc: 'That sounds good. Let’s set two goals for the next quarter and review them in our next 1:1.', opts: [
          ['Great. I’ll draft them and send them to you by Friday.', 'end_good', 2, 'You own your goals — managers love that.'],
          ['Ok, you decide them.', 'end_meh', 1, 'Better to offer to draft them yourself.'],
        ] },
        end_good: { npc: 'Perfect. Good conversation — thanks!', end: 'A great 1:1: you asked for feedback, took it well and turned it into actions.' },
        end_meh: { npc: 'Alright, let’s pick it up next time.', end: 'Bring a topic, accept feedback without defending, and propose next steps.' },
      },
    },
    {
      id: 'ask-help', e: '🆘', title: 'Asking a senior colleague for help', who: 'Mei (senior engineer)',
      setting: 'Your build keeps failing and you’ve been stuck for an hour. You message Mei on Slack.',
      nodes: {
        start: { npc: '(You open a chat with Mei.)', opts: [
          ['Hi Mei, sorry to bother you — have you got five minutes? I’m stuck on a build error and I think you might know the answer.', 'explain', 2, 'Polite, and you say why you’re messaging straight away.'],
          ['Hello.', 'hello', 0, 'Don’t send just “Hello” and wait — say what you need in the same message.'],
          ['My build is broken, fix it please.', 'rude', 0, 'Sounds like an order. Ask, and explain.'],
        ] },
        hello: { npc: 'Hi… did you need something?', opts: [
          ['Yes, sorry! I’m stuck on a build error — have you got five minutes to take a look?', 'explain', 2, 'Good recovery.'],
          ['Yes.', 'explain', 1, 'Say what you need straight away.'],
        ] },
        rude: { npc: 'Uh… what’s the error?', opts: [
          ['Sorry, that came out wrong! The build fails at the test step with a timeout. I’ve already tried clearing the cache.', 'explain2', 2, 'Good recovery: apology + a clear description.'],
          ['Some error, I don’t know.', 'end_meh', 0, 'Too vague to help.'],
        ] },
        explain: { npc: 'Sure. What’s happening?', opts: [
          ['The build fails at the test step with a timeout. I’ve already tried clearing the cache and re-running it, but it fails every time.', 'explain2', 2, 'Perfect: the problem + what you’ve tried.'],
          ['It is not working.', 'vague', 0, 'Say what fails and what you tried.'],
        ] },
        vague: { npc: 'What exactly isn’t working?', opts: [
          ['Sorry — the test step times out. I’ve tried clearing the cache.', 'explain2', 1, 'Better.'],
          ['Everything.', 'end_meh', 0, 'Nobody can help with “everything”.'],
        ] },
        explain2: { npc: 'Ah, that’s probably the new database container — it takes longer to start. Try increasing the timeout to 120 seconds.', opts: [
          ['That makes sense! I’ll try that now. Thanks so much — I really appreciate your help.', 'end_good', 2, 'Warm thanks builds relationships.'],
          ['Ok.', 'end_ok', 1, 'Don’t forget to say thank you!'],
        ] },
        end_good: { npc: 'Any time! Let me know if it works.', end: 'Great: you asked politely, explained clearly and thanked her.' },
        end_ok: { npc: '…No problem.', end: 'It worked, but a warmer thank-you helps next time you need help.' },
        end_meh: { npc: 'Maybe send me the logs when you have them.', end: 'Help is easier when you share the error, what you tried, and a polite question — all in one message.' },
      },
    },
    {
      id: 'incident-call', e: '🚨', title: 'Explaining a production incident', who: 'Priya (head of engineering)',
      setting: 'You’re on call. The payment service is down, and the head of engineering calls you.',
      nodes: {
        start: { npc: 'Hi, I just saw the alerts. What’s going on?', opts: [
          ['Hi Priya. The payment service has been down since 10:15, so customers can’t check out. We’re investigating, and I’ll give you an update in 15 minutes.', 'cause', 2, 'What + since when + impact + next update. Perfect.'],
          ['Payment is not working.', 'short', 1, 'True, but add since when, the impact and when you’ll update.'],
          ['Everything is broken, I don’t know what happened!', 'panic', 0, 'Stay calm and factual.'],
        ] },
        short: { npc: 'Since when, and who is affected?', opts: [
          ['Since 10:15, and it affects every customer trying to pay. I’ll update you in 15 minutes.', 'cause', 2, 'Clear facts.'],
          ['Not sure.', 'panic', 0, 'Give what you DO know.'],
        ] },
        panic: { npc: 'Okay, let’s slow down. What do we know so far?', opts: [
          ['Sorry. We know the payment service stopped at 10:15, so customers can’t pay. The team is checking the logs now.', 'cause', 2, 'Good — calm and factual.'],
          ['Nothing yet.', 'end_bad', 0, 'There is always something you know: what, since when, impact.'],
        ] },
        cause: { npc: 'Thanks. Any idea about the cause?', opts: [
          ['It looks like an expired SSL certificate. We’re renewing it now, which should take about ten minutes.', 'fixed', 2, 'Cause + action + an estimate.'],
          ['Maybe it’s the cloud provider’s fault.', 'blame', 0, 'Don’t guess or blame without evidence.'],
        ] },
        blame: { npc: 'Do we have any evidence of that?', opts: [
          ['Not yet — sorry. Let me check the logs before I say more. I’ll update you in five minutes.', 'fixed', 1, 'Good correction — avoid guessing.'],
          ['No.', 'end_bad', 0, 'Unhelpful.'],
        ] },
        fixed: { npc: 'Okay. Once it’s back up, can you send a short update to the wider team?', opts: [
          ['Sure. Once it’s confirmed, I’ll send an incident update with the cause, the impact and the next steps. Going forward, we’ll add alerts for certificate expiry.', 'end_good', 2, 'Excellent: “once” + a clear plan + prevention.'],
          ['Ok, I will update.', 'end_ok', 1, 'Say what the update will include.'],
        ] },
        end_good: { npc: 'Excellent — clear and calm. Thank you.', end: 'Perfect incident communication: facts, impact, cause, action, timing and prevention.' },
        end_ok: { npc: 'Thanks.', end: 'Fixed — but a clear plan for the update and for prevention builds more trust.' },
        end_bad: { npc: 'Okay, I’ll join the incident call myself.', end: 'In an incident, people need facts: what, since when, impact, and when the next update is.' },
      },
    },
  ]);
})(window.SD);
