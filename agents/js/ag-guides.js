// Guided agent lessons, part 1: the idea, and building one. Format: see js/guide.js.
// One story runs through all of them: a small lamp shop, Asha who answers customer emails, and order 4471.
(function (SD) {
  'use strict';
  const P = SD.agProg;
  SD.guide.add([

    // ───────────── The idea ─────────────
    {
      id: 'what-is-agent', mins: 8, title: 'What is an agent?',
      story: '<p>You work at a small lamp shop. Asha answers customer emails all day. One email says: <q>Where is my order 4471?</q></p><p>You connect a chatbot to help her. It answers: <q>I’m sorry, I can’t see your order.</q></p>',
      guess: ['What does the chatbot need?', ['A bigger model that was trained on more shop emails', 'A way to look inside the shop’s order system', 'A longer and more polite instruction'], 1, 'The model is clever enough. It just can’t see your order system.'],
      steps: [
        {
          h: 'A model only reads and writes text',
          t: 'A {{model}} gets text and gives text back. That is all it does. It has never seen your shop.',
          see: { type: 'two', a: { h: 'A model alone can', tone: 'good', items: ['write a polite email', 'explain a long document', 'translate to Hindi'] }, b: { h: 'A model alone cannot', tone: 'bad', items: ['open your order system', 'send an email', 'know what happened today'] } },
          q: ['You ask a model alone: “Where is order 4471?” What will happen?', ['It opens your order system and checks it', 'It says it can’t know, or it makes something up', 'It asks the delivery company'], 1, 'It has no way to check. So it can only be honest, or guess. A guess is the dangerous one.'],
        },
        {
          h: 'A tool lets the model ask for help',
          t: ['A {{tool}} is a normal function in your code, for example <code>get_order(id)</code>. You tell the model that this tool exists.', 'Now the model can <b>ask</b> for it. Look at who does what:'],
          see: { type: 'trace', rows: [['customer', 'Where is my order 4471?'], ['model', 'Please run <code>get_order("4471")</code>.'], ['code', 'Runs the function.'], ['tool', 'Shipped Monday, arrives Thursday.'], ['model', 'Your lamp left on Monday. It should arrive on Thursday.', 'good']] },
          q: ['Who ran <code>get_order</code>?', ['The model', 'Your code', 'The customer’s computer'], 1, 'The model only wrote a request. Your code did the work. This is the most important idea in the whole course.'],
        },
        {
          h: 'Repeat it, and you have an agent',
          t: ['Some questions need more than one tool. <q>My order is late. Can I get my money back?</q> needs the order first, then the refund rules.', 'So your code repeats the same steps in a {{loop}}. A model + tools + this loop is an {{agent}}.'],
          see: { type: 'order', cap: 'Build the loop', items: ['The model reads the conversation', 'The model asks for a tool', 'Your code runs the tool', 'The result goes back into the conversation', 'The model answers in normal text, and the loop stops'] },
          q: ['When does a healthy run stop?', ['After exactly three tools', 'When it has used every tool in the list at least once', 'When the model answers without asking for a tool'], 2, 'No tool request means the model has what it needs. That is the normal end.'],
        },
        {
          h: 'The model chooses the next step',
          t: ['In normal code, <b>you</b> decide the next step with <code>if</code> and <code>for</code>. In an agent, <b>the model</b> decides it while the program runs.', 'This is useful when you can’t know the steps before. It is also the risk, because the model can choose a bad step. So your code must set limits. You will build those limits later in this path.'],
          see: { type: 'play', id: 'loop-sim', cap: 'Watch a full run', try: 'press ▶ Run. Then change the scenario and see a run go wrong.' },
          q: ['What makes an agent different from normal software?', ['It runs on a faster computer', 'It uses a bigger computer', 'The model decides which step comes next'], 2, 'Same tools, same computer. The difference is who chooses the path.'],
        },
      ],
      say: ['Asha asks: “What is this agent thing you are building?” Answer in 2–3 sentences.', 'It is a language model that can ask for tools, like looking up an order. My code runs the tool and gives the result back. This repeats until the model can answer the customer.'],
      do: { t: 'Think of one small task from your own work. Write down three things: the goal, two tools it needs, and how you know it is finished.', done: 'you can point at each line and say who does it: the model, or your code.' },
      recap: ['A model only reads and writes text.', 'The model <b>asks</b> for a tool. Your code <b>runs</b> it.', 'Agent = model + tools + a loop that stops when no tool is asked for.'],
      hi: 'मॉडल सिर्फ़ टेक्स्ट पढ़ता और लिखता है। वह टूल माँगता है, पर उसे चलाता आपका कोड है। यही चक्र तब तक चलता है जब तक मॉडल सीधा जवाब न दे दे — इसी को एजेंट कहते हैं।',
    },

    {
      id: 'three-tiers', mins: 7, title: 'Do you even need an agent?',
      story: '<p>Your boss is excited: <q>Let’s make everything an agent!</q></p><p>The list has three jobs. Translate the product texts. Read invoices and check them against the orders. Find out why last night’s website update failed.</p>',
      guess: ['How many of these three jobs need an agent?', ['All three', 'One', 'None'], 1, 'Only the last one. You will see why in a minute.'],
      steps: [
        {
          h: 'Three sizes of AI software',
          t: 'Start small. Go bigger only when you must.',
          see: { type: 'table', head: ['Size', 'What it is', 'Who chooses the steps?'], rows: [['<b>1. One call</b>', 'You ask once, you get one answer', 'You'], ['<b>2. {{Workflow}}</b>', 'A fixed list of steps in your code. Some steps call a model', 'You'], ['<b>3. {{Agent}}</b>', 'A loop with tools', 'The model']] },
          q: ['A workflow and an agent can use the same tools. So what is different?', ['Who chooses the order of the steps', 'The programming language', 'Workflows can’t call a model, and agents can'], 0, 'In a workflow you wrote the order down. In an agent the model decides it.'],
        },
        {
          h: 'The test: can you write the steps down?',
          t: ['Take a paper. Write the steps of the job. If you can write all of them, it is a <b>workflow</b>. Build that.', 'If you get stuck and can only write <q>look around and decide</q>, that part may need an <b>agent</b>.'],
          see: { type: 'sort', ask: 'What size does each job need?', bins: ['One call', 'Workflow', 'Agent'], items: [
            ['Translate 500 product texts', 0, 'Text in, text out. Nothing to decide.'],
            ['Read an invoice, compare it with the order, flag differences', 1, 'The steps are the same every time.'],
            ['Find out why last night’s update failed', 2, 'Which log to open next depends on what the first log says.'],
            ['Every morning, send a summary of yesterday’s orders to Slack', 1, 'Same path every day: get orders, summarise, send.'],
          ] },
          q: ['You can write down every step of a job. What should you build?', ['An agent, because it is more modern', 'A workflow', 'Two agents that check each other'], 1, 'If you know the steps, code them. It is cheaper, faster and easier to test.'],
        },
        {
          h: 'What an agent costs you',
          t: 'An agent calls the model many times. Each call sends the whole conversation again. So it is slower and costs more. It may also take a different path each time, which makes it harder to test.',
          see: { type: 'play', id: 'tier-compare', cap: 'The same ticket, three ways' },
          q: ['Which one is a good reason to choose an agent?', ['The demo looks impressive', 'The job is important, so it should use the most modern technology', 'The next step depends on what we find in the last step'], 2, 'That is the one thing a fixed workflow can’t do.'],
        },
      ],
      say: ['Your boss wants an agent that reads invoices. Explain why a workflow is better.', 'We know every step: read the invoice, find the order, compare, flag differences. So we can write the steps in code. It will be cheaper, faster, and it does the same thing every time.'],
      do: { t: 'Write the three jobs your team talks about most. Next to each one write <b>one call</b>, <b>workflow</b> or <b>agent</b>, and one reason.', done: 'for each “agent” you can name the decision that the model must make.' },
      recap: ['Try one call first, then a workflow, then an agent.', 'If you can write the steps down, it is a workflow.', 'Use an agent only when the next step depends on what you just found.'],
      hi: 'पहले एक कॉल, फिर वर्कफ़्लो, और सबसे आखिर में एजेंट। अगर आप सारे कदम लिख सकते हैं, तो एजेंट की ज़रूरत नहीं है। एजेंट तभी, जब अगला कदम पिछले नतीजे पर निर्भर हो।',
    },

    {
      id: 'tool-calling', mins: 9, title: 'How the model asks for a tool',
      story: '<p>You know that the model only <i>asks</i>. But what does it look like when it asks? Does it write a sentence? How does your code know which function to run?</p>',
      guess: ['How does the model ask your code to run <code>get_order</code>?', ['It writes and runs a short Python program', 'It sends a small piece of data with the tool’s name and inputs', 'It opens a connection to your database'], 1, 'The request is plain data. Your code reads it and decides what to do.'],
      steps: [
        {
          h: 'You describe the tool',
          t: 'With every call, you send a list of tools. The model never sees your Python function. It sees only this description:',
          see: { type: 'code', lang: 'py', c: 'tools = [{\n    "name": "get_order",\n    "description": "Find one order by its number. Use it when the "\n                   "customer asks where an order is.",\n    "input_schema": {\n        "type": "object",\n        "properties": {"order_id": {"type": "string"}},\n        "required": ["order_id"],\n    },\n}]', notes: [['name', 'what the model writes when it wants this tool'], ['description', 'helps the model decide <b>when</b> to use it'], ['input_schema', 'the {{schema}}: which inputs the tool needs']] },
          q: ['Your function works, but the model never uses it. What do you check first?', ['The description', 'The speed of the function', 'The colour of the logs'], 0, 'The model chooses from the description. If the text is unclear, the choice is bad.'],
        },
        {
          h: 'The model sends a request',
          t: ['The answer from the API has a field called <code>stop_reason</code>. If it says <code>"tool_use"</code>, the model wants a tool. Inside the answer you find a block like this:'],
          see: { type: 'code', lang: 'json', c: '{\n  "type": "tool_use",\n  "id": "toolu_01",\n  "name": "get_order",\n  "input": { "order_id": "4471" }\n}' },
          after: 'It is only data. Nothing has happened yet.',
          q: ['<code>stop_reason</code> is <code>"tool_use"</code>. What does it mean?', ['The tool has finished', 'The model waits for you to run a tool', 'The tool has a problem, and the run is finished'], 1, 'The model stopped writing because it needs a result from you.'],
        },
        {
          h: 'You send the result back',
          t: ['Your code runs the function. Then it sends a <code>tool_result</code> back, with the <b>same id</b>. The id connects the answer to the question.', 'This matters because the model can ask for two tools at once. Then you send both results back in <b>one</b> message.'],
          see: Object.assign({ cap: 'Run it here. No API key needed.' }, P.call),
          q: ['Why does the result need the same id?', ['To make it secret', 'So the model knows which request this result belongs to', 'So that the API can find the function in your code faster'], 1, 'With two requests open, the id is the only way to match them.'],
        },
        {
          h: 'When the tool fails',
          t: 'Sometimes the function fails. Don’t hide it. Send a <code>tool_result</code> with <code>"is_error": true</code> and a clear message. The model reads it and can try something else.',
          see: { type: 'play', id: 'tool-call-anatomy', cap: 'The full round trip' },
          q: ['The order system is down. What do you send back?', ['Nothing. The model will notice it', 'A tool_result with is_error and a short message', 'An empty text'], 1, 'If you send nothing, the conversation is broken. If you send an empty text, the model may guess.'],
        },
      ],
      say: ['Explain the three messages of one tool call: description, request, result.', 'I describe the tool with a name, a description and its inputs. The model sends a tool_use request with an id. My code runs the tool and sends a tool_result with the same id.'],
      do: { t: 'Press ✏️ Edit. Change the request so it asks for order <code>4472</code> with id <code>toolu_02</code>. Before you run it, say what the output will be.', code: P.call.c, run: true, done: 'the output shows <code>toolu_02</code>, and you guessed it before you pressed Run.' },
      recap: ['The model sees the <b>description</b>, never your function.', '<code>tool_use</code> = the request. <code>tool_result</code> = your answer.', 'Always use the same id, and always send something back, also when it fails.'],
      hi: 'मॉडल टूल का सिर्फ़ विवरण देखता है, आपका फ़ंक्शन नहीं। वह tool_use भेजता है; आप उसी id के साथ tool_result लौटाते हैं। टूल फ़ेल हो जाए, तब भी साफ़ संदेश ज़रूर भेजें।',
    },

    {
      id: 'context-memory', mins: 8, title: 'The model forgets everything',
      story: '<p>Your agent works. A customer writes: <q>My order is 4471.</q> Then: <q>When will it arrive?</q></p><p>It answers well. So the model remembers the number… right?</p>',
      guess: ['How does the model know the number in the second message?', ['It looked it up on the internet', 'Your code sent the first message again', 'The model learned it from the first message and stored it'], 1, 'The model remembers nothing between two calls. Your code sends the whole conversation each time.'],
      steps: [
        {
          h: 'Every call starts from zero',
          t: 'Each call is like a new colleague who knows nothing. You must hand over all the papers: your instructions, the tool list, and every message so far. All of this together is the {{context}}.',
          see: { type: 'trace', cap: 'What you really send', rows: [['code', 'Call 1 sends: <b>instructions + message 1</b>'], ['model', 'Answer 1'], ['code', 'Call 2 sends: <b>instructions + message 1 + answer 1 + message 2</b>'], ['model', 'Answer 2'], ['code', 'Call 3 sends: <b>all of that, and message 3</b>']] },
          q: ['You forget to send message 1 again. What happens in call 2?', ['The model still knows it', 'The model doesn’t know the order number', 'The API adds it from its history'], 1, 'If it isn’t in the context, the model has never heard of it.'],
        },
        {
          h: 'So long runs get expensive',
          t: 'You pay for each {{token}} you send. If every step sends everything again, the total grows fast.',
          see: { type: 'bars', title: 'Tokens sent in one run (each step adds 1,500 tokens)', rows: [['10 steps', 87500], ['20 steps', 325000], ['30 steps', 712500]], labelWidth: 90, fmt: (v) => (v >= 1000 ? Math.round(v / 1000) + 'k' : String(v)), note: '3 times more steps, about 8 times more tokens.' },
          q: ['A run goes from 10 steps to 30 steps. What happens to the tokens you send?', ['They grow about 3 times', 'They stay the same', 'They grow much more than 3 times'], 2, 'Late steps send all the early steps again. So the last steps are the most expensive ones.'],
        },
        {
          h: 'Real memory is something you build',
          t: ['The conversation disappears when the run ends. If the agent must know something tomorrow, <b>save it</b>: in a file or a database. Then give the agent a tool to read it.', 'The same idea works for company documents. Don’t send all of them. Give the agent a <code>search_docs</code> tool, and it reads only the part it needs.'],
          see: { type: 'sort', ask: 'Where should each thing live?', bins: ['In the conversation', 'Saved, with a tool to read it'], items: [
            ['The order number in this chat', 0, 'Needed now, for a few minutes.'],
            ['“This customer prefers Hindi”', 1, 'Useful next week too, so save it.'],
            ['The 80-page refund manual', 1, 'Too big to send each time. Search it.'],
          ] },
          q: ['How do you give an agent 500 pages of documents?', ['Send all pages in every call', 'Give it a search tool', 'Train a new model'], 1, 'With a search tool the model reads only a few useful lines. It is cheaper, and the model is less confused.'],
        },
      ],
      say: ['A teammate says: “The model remembered my name!” What really happened?', 'The model doesn’t remember anything. Our code sent the whole conversation again, and your name was in it. If we want to keep the name for tomorrow, we must save it ourselves.'],
      do: { t: 'Run this small program. Then press ✏️ Edit and change <code>PER_STEP</code> from 1500 to 500, as if you made the tool results shorter. How much do 30 steps cost now?', code: P.memory.c, run: true, done: 'you can say why shorter tool results save so much money.' },
      recap: ['The model remembers nothing between calls.', 'You send everything again each time, so long runs get expensive fast.', 'To remember for later: save it, and give the agent a tool to read it.'],
      hi: 'मॉडल को पिछली कॉल की कोई याद नहीं रहती। हर बार पूरी बातचीत दोबारा भेजनी पड़ती है, इसलिए लंबे रन महँगे होते हैं। जो बात कल भी चाहिए, उसे खुद सेव करें।',
    },

    // ───────────── Build one ─────────────
    {
      id: 'loop-by-hand', mins: 10, title: 'Build the loop yourself',
      story: '<p>Time to build. You will write a full agent for the lamp shop. It is about 30 lines of Python.</p><p>We use a <b>pretend model</b>, so it is free and works in this page. At the end you see the same loop with the real Claude API.</p>',
      guess: ['What is the hardest part of an agent loop?', ['Difficult mathematics', 'Nothing. It is a short loop with one <code>if</code>', 'Teaching the model to repeat its steps'], 1, 'The loop is simple. Good tools and good limits are the hard part, and they come next.'],
      steps: [
        {
          h: 'The loop has three jobs',
          t: 'On each turn, your code does this:',
          see: { type: 'flow', nodes: ['Ask the model', 'No tool wanted? Return the answer', 'Run the tool', 'Add the result to the messages'], note: 'Then it starts again from the left.' },
          q: ['The model’s reply has no tool request. What does your code do?', ['Ask the model again', 'Return the text as the final answer', 'Run the last tool one more time to check the result'], 1, 'No tool request means finished.'],
        },
        {
          h: 'Run it',
          t: 'Read the code first. Find the three jobs in <code>run()</code>. Then press ▶ Run.',
          see: P.loop,
          q: ['Which line stops a run that never ends?', ['<code>for step in range(10)</code>', '<code>print("ANSWER:", ...)</code>', '<code>TOOLS = {...}</code>'], 0, 'Without a limit, a confused model could go on forever and you would pay for it.'],
        },
        {
          h: 'The same loop with Claude',
          t: 'The shape is the same. Only the names are different. This part needs an API key, so just read it here.',
          see: { type: 'code', lang: 'py', c: 'import anthropic\nclient = anthropic.Anthropic()\n\nmessages = [{"role": "user", "content": "Where is my order 4471?"}]\nfor step in range(10):\n    reply = client.messages.create(model="claude-opus-5-6", max_tokens=16000,\n                                   tools=tools, messages=messages)\n    messages.append({"role": "assistant", "content": reply.content})\n    if reply.stop_reason != "tool_use":\n        break\n    results = []\n    for block in reply.content:\n        if block.type == "tool_use":\n            results.append({"type": "tool_result", "tool_use_id": block.id,\n                            "content": TOOLS[block.name](**block.input)})\n    messages.append({"role": "user", "content": results})\n\nprint("".join(b.text for b in reply.content if b.type == "text"))', notes: [['content: reply.content', 'save the <b>whole</b> reply, not only the text, or the ids are lost'], ['results', 'all tool results go back in one message']] },
          q: ['Why do we save the whole <code>reply.content</code> and not only its text?', ['It is shorter', 'The tool request and its id are in there', 'The API refuses short replies'], 1, 'If you drop the request, your tool_result points to an id that does not exist, and the API returns an error.'],
        },
      ],
      say: ['Explain what happens in one turn of the loop.', 'My code sends the messages to the model. If the reply asks for a tool, I run it and add the result to the messages. If not, the reply is the final answer.'],
      do: { t: ['Break it on purpose. Press ✏️ Edit and delete the line that starts with <code>messages.append({"role": "tool"</code>. Before you run it, guess the answer.'], code: P.loop.c, run: true, done: 'you saw a wrong answer and can explain it: the model never got the tool result.' },
      recap: ['Ask, check, run, add the result, repeat.', 'Always set a maximum number of steps.', 'Save the full reply, and send every tool result back.'],
      hi: 'लूप सीधा है: मॉडल से पूछो, टूल माँगा हो तो चलाओ, नतीजा messages में जोड़ो, फिर दोहराओ। अधिकतम कदमों की सीमा हमेशा रखें, और हर टूल का नतीजा वापस भेजें।',
    },

    {
      id: 'tool-design', mins: 8, title: 'Write tools the model understands',
      story: '<p>Your agent has two tools: <code>search</code> and <code>get_data</code>. A customer asks for the refund rules. The agent calls <code>get_data</code> with the text <q>refund</q> and gets nothing.</p>',
      guess: ['What is the best first fix?', ['Buy a stronger model', 'Write clearer names and descriptions', 'Write a longer system prompt'], 1, 'Even a person could not guess what <code>get_data</code> does.'],
      steps: [
        {
          h: 'The model sees only the words',
          t: 'Imagine a new colleague who gets a list of tool names on paper, and nothing else. Would they choose the right one?',
          see: { type: 'two', a: { h: 'Unclear', tone: 'bad', items: ['<code>get_data</code>', '“Gets data.”'] }, b: { h: 'Clear', tone: 'good', items: ['<code>search_shop_rules</code>', '“Search the shop’s rules about refunds and delivery. Use it for questions about what is allowed. Don’t use it to find an order. Returns up to 5 lines.”'] } },
          q: ['Which part is missing in most tool descriptions?', ['When to use it, and when not to', 'The name of the programmer', 'A full copy of the function’s source code'], 0, 'The model must choose between tools. “When” and “when not” make the choice easy.'],
        },
        {
          h: 'A good description answers four questions',
          t: 'Write 3–4 short sentences:',
          see: { type: 'table', head: ['Question', 'Example for <code>get_order</code>'], rows: [['What does it do?', 'Find one order by its number.'], ['When should I use it?', 'Use it when a customer asks where an order is.'], ['When not?', 'Don’t use it to search by customer name.'], ['What comes back?', 'Returns status and delivery day, or “no such order”.']] },
          q: ['The agent uses <code>get_order</code> with a customer’s name. Which sentence would help?', ['“This tool is very fast.”', '“Don’t use it to search by customer name.”', '“Always use this tool first, for every question about customers.”'], 1, 'Tell the model about the mistake before it makes it.'],
        },
        {
          h: 'Return small, useful text',
          t: ['The result goes into the {{context}}. You pay for it again on every later step. So don’t return the full database row with 60 fields. Return the two or three facts the agent needs.', 'And when nothing is found, say what to do next. An empty answer teaches the model nothing.'],
          see: { type: 'two', a: { h: 'Poor results', tone: 'bad', items: ['<code>[]</code>', '4,000 lines of JSON', '<code>Error 500</code>'] }, b: { h: 'Good results', tone: 'good', items: ['“No order 4417. Similar number: 4471.”', '“4471: shipped Monday, arrives Thursday.”', '“Order system is down. Tell the customer we will write back.”'] } },
          q: ['A search finds nothing. What is the best result?', ['An empty list', '“No rules found for ‘money back’. Try the word ‘refund’.”', 'The complete list of all shop rules'], 1, 'Now the model knows what happened and what to try next.'],
        },
        {
          h: 'See the difference',
          t: 'Try weak and clear descriptions on the same 20 requests.',
          see: { type: 'play', id: 'tool-pick', try: 'compare the hit rate of weak and sharp descriptions.' },
        },
      ],
      say: ['Your teammate wrote a tool called <code>do_task</code> with the description “does the task”. Give friendly feedback.', 'The model can’t guess what this tool does. Please give it a clear name, and say when to use it, when not to use it, and what it returns.'],
      do: { t: 'Write a description for a tool <code>cancel_order</code>. Answer all four questions, in four short sentences.', code: '# One good answer:\n"""Cancel one order that has not been shipped yet.\nUse it only when the customer clearly asks to cancel.\nDon\'t use it for refunds or for changing the address.\nReturns "cancelled", or the reason why it was not possible."""', done: 'a person who has never seen your code would use the tool correctly.' },
      recap: ['The model sees the name and the description, not your code.', 'Say: what, when, when not, and what comes back.', 'Return short results. If nothing is found, say what to try next.'],
      hi: 'मॉडल आपका कोड नहीं देखता, सिर्फ़ टूल का नाम और विवरण देखता है। लिखें: क्या करता है, कब इस्तेमाल करें, कब नहीं, और क्या लौटाता है। नतीजा छोटा और काम का रखें।',
    },

    {
      id: 'errors-as-feedback', mins: 7, title: 'Errors help the agent',
      story: '<p>A customer types the wrong number: <q>Where is my order 4417?</q> The real number is 4471.</p><p>Your function raises an error: <code>no order 4417</code>. The whole program stops. The customer gets no answer.</p>',
      guess: ['What should happen with this error?', ['The program should stop, because errors are bad', 'The model should get to read it', 'The error should be hidden'], 1, 'A person would read the error and check the number. Let the model do the same.'],
      steps: [
        {
          h: 'Crash, or continue?',
          t: 'In normal code, an error stops the program. In an agent, an error is <b>information</b>. Catch it, turn it into text, and give it to the model.',
          see: { type: 'trace', rows: [['model', 'Please run <code>get_order("4417")</code>.'], ['tool', 'ERROR: no order 4417. Similar number: 4471', 'bad'], ['model', 'Please run <code>get_order("4471")</code>.'], ['tool', 'Shipped Monday, arrives Thursday.'], ['model', 'Did you mean order 4471? It arrives on Thursday.', 'good']] },
          q: ['What helped the model to find the right order?', ['It is good at guessing', 'The error text gave a hint', 'It knows many order numbers'], 1, '“Similar number: 4471” is a great error message. It says what is wrong and what to try.'],
        },
        {
          h: 'Three lines of code',
          t: 'Look at <code>run_tool</code>. The <code>try</code> and <code>except</code> are the whole trick. Run it.',
          see: P.errors,
          q: ['With the real API, how do you mark a failed result?', ['<code>"is_error": true</code> in the tool_result', 'You don’t send any tool_result', 'You write the text in capital letters'], 0, 'The model then knows that this is an error, not normal data.'],
        },
        {
          h: 'Watch for the same mistake again and again',
          t: 'Sometimes the model repeats the same failed call. Your code can notice this. Remember the last calls. If the same tool with the same input comes again, answer: <q>You already tried this. Try something different, or answer with what you have.</q>',
          q: ['The model makes the same failed call three times. What is the best answer from your code?', ['Run it a fourth time', '“You already tried this. Try something different.”', 'Raise an exception, so that somebody looks at the problem'], 1, 'You break the circle and still let the model find another way.'],
        },
      ],
      say: ['Why do we give errors to the model and not crash?', 'An error is information. The model can read what went wrong and try another way. If we crash, the customer gets nothing.'],
      do: { t: 'Press ✏️ Edit. In <code>run_tool</code>, delete the <code>try:</code> and <code>except</code> lines so only <code>return get_order(**args)</code> is left. Run it and look at the last line.', code: P.errors.c, run: true, done: 'you saw the crash, and you know which three lines prevent it.' },
      recap: ['An error is feedback for the model, not the end of the run.', 'Good error text says what is wrong and what to try.', 'Stop the model from repeating the same failed call.'],
      hi: 'एजेंट में एरर एक जानकारी है। उसे पकड़ें, टेक्स्ट बनाएँ और मॉडल को दें, ताकि वह दूसरा तरीका आज़मा सके। अच्छा एरर बताता है कि क्या गलत है और आगे क्या करना है।',
    },

    {
      id: 'stop-conditions', mins: 7, title: 'Make sure it stops',
      story: '<p>On Friday evening you start the agent on 200 emails and go home. One email confuses it. It searches for <q>refund rules</q> again and again, all weekend.</p><p>On Monday you open the bill.</p>',
      guess: ['What was missing?', ['A limit in your code', 'A better internet connection', 'A second agent'], 0, 'The model has no feeling for time or money. Your code must count.'],
      steps: [
        {
          h: 'Four ways to stop',
          t: 'The first one is the good end. The other three protect you.',
          see: { type: 'table', head: ['Stop', 'Question', 'Example'], rows: [['The model is finished', 'Does it ask for a tool?', 'No → done'], ['Steps', 'How many turns so far?', 'Max 20'], ['Time', 'How long is it running?', 'Max 5 minutes'], ['Money', 'How much did it cost?', 'Max $1']] },
          q: ['Why is “max 20 steps” alone not enough?', ['Nobody can count to 20', 'One step can take very long or cost a lot', 'The model can change the number'], 1, 'A single slow tool can hang for an hour. So you also limit time and money.'],
        },
        {
          h: 'Watch the limits work',
          t: 'This pretend model is confused forever. See which limit saves you.',
          see: P.stops,
          q: ['Why does each step cost a little more than the step before?', ['The model gets tired', 'The conversation gets longer, and we send all of it', 'The question gets more difficult'], 1, 'You learned this in “The model forgets everything”.'],
        },
        {
          h: 'Stop kindly',
          t: 'Don’t just cut the run. One step before the limit, tell the model: <q>You have one step left. Answer with what you have.</q> Then you get a useful half-answer and not silence.',
          see: { type: 'play', id: 'budget-play', try: 'change the limits. Which stop comes first?' },
          q: ['The agent has one step left. What is best?', ['Say nothing and cut it off', 'Tell it to answer now with what it knows', 'Start the whole run again with a much higher limit'], 1, 'Asha can work with “I found the order, but not the refund rule”. She can’t work with nothing.'],
        },
      ],
      say: ['Which limits do you set before you run an agent alone overnight, and why?', 'I set a limit for steps, time and money. The model can’t feel when it is stuck, so my code must stop it. Before the last step I ask it for a short summary.'],
      do: { t: 'Press ✏️ Edit and change <code>MAX_STEPS</code> to 20. First guess: which limit stops it now, and after how many steps?', code: P.stops.c, run: true, done: 'you saw “money limit” and you know after which step.' },
      recap: ['Four stops: finished, steps, time, money.', 'Count in your code. The model can’t do it for you.', 'Before the last step, ask for the best answer so far.'],
      hi: 'मॉडल को समय या पैसे का अंदाज़ा नहीं होता, इसलिए सीमा आपका कोड लगाता है: कदम, समय और पैसा। आखिरी कदम से पहले मॉडल से कहें कि जो पता है, उसी से जवाब दे।',
    },

    {
      id: 'observability', mins: 7, title: 'See what the agent did',
      story: '<p>Asha says: <q>The agent was very slow this morning, and the answer was strange.</q></p><p>You open the program. It prints only the final answer. You have no idea what happened inside.</p>',
      guess: ['What do you wish you had?', ['A video of the screen', 'A list of every step the agent took', 'The same question again, to see if the answer changes'], 1, 'That list is called a trace. It turns “strange” into something you can fix.'],
      steps: [
        {
          h: 'One line per step',
          t: 'A {{trace}} is a simple {{log}}. After each step, write one line to a file: which tool, which input, did it work, how long, how many tokens.',
          see: { type: 'code', lang: 'jsonl', c: '{"step": 1, "tool": "get_order",    "ok": true,  "ms": 120,   "tokens": 2100}\n{"step": 2, "tool": "search_rules", "ok": false, "ms": 30000, "tokens": 2300}\n{"step": 3, "tool": "search_rules", "ok": true,  "ms": 400,   "tokens": 9800}\n{"step": 4, "tool": "draft_reply",  "ok": true,  "ms": 90,    "tokens": 10100}' },
          q: ['Look at the lines. Why was the run slow?', ['Step 3 returned too many tokens, and that took the time', 'Step 2 waited 30 seconds and failed', 'Step 4 wrote the reply'], 1, '30000 ms is 30 seconds. The search was the problem, not the model.'],
        },
        {
          h: 'Three questions for every trace',
          t: 'Read the trace from top to bottom and ask:',
          see: { type: 'table', head: ['Problem', 'Look for', 'In our example'], rows: [['Slow', 'the biggest <code>ms</code>', 'step 2'], ['Wrong answer', 'the first <code>ok: false</code>, or the first strange input', 'step 2'], ['Expensive', 'a big jump in <code>tokens</code>', 'step 3: +7,500']] },
          q: ['Tokens jump from 2,300 to 9,800 in step 3. What is the most likely reason?', ['The tool returned a very long text', 'The model changed to a more expensive version', 'The clock was wrong'], 0, 'Long tool results are the usual reason for a jump. Shorten the result.'],
        },
        {
          h: 'Let a program find it',
          t: 'With 200 runs you can’t read every line. But a trace is data, so a few lines of Python can find the problem.',
          see: P.trace,
          q: ['Why write the line after <b>each</b> step and not at the end?', ['It looks nicer', 'If the program crashes, you still have the steps before the crash', 'So that the model learns from the file'], 1, 'The runs that crash are exactly the ones you want to read.'],
        },
      ],
      say: ['Asha reports a strange answer. What do you do first?', 'I open the trace of that run. I look for the first step that failed or had a strange input. Then I know if the problem is a tool, the data, or the model.'],
      do: { t: 'Press ✏️ Edit. At the end, add these two lines, so the program prints only the failed steps:', code: P.trace.c + '\n\n# add your two lines here:\n# for s in steps:\n#     if not s["ok"]: print("Failed:", s["tool"])', run: true, done: 'it prints <code>Failed: search_rules</code>.' },
      recap: ['Write one line per step, as it happens.', 'Slow → biggest time. Wrong → first failed step. Expensive → jump in tokens.', 'No trace means you can only guess.'],
      hi: 'हर कदम के बाद एक लाइन लिखें: कौन-सा टूल, कितना समय, सफल या फ़ेल, कितने टोकन। धीमा है तो सबसे बड़ा समय देखें, गलत है तो पहला फ़ेल कदम, महँगा है तो टोकन की छलाँग।',
    },

    {
      id: 'context-management', mins: 8, title: 'Keep the conversation small',
      story: '<p>Your agent reads a log file to find an error. The log has 4,000 lines. After that, every step is slow and expensive, and the agent has forgotten what you asked for.</p>',
      guess: ['Which text fills the conversation most?', ['Your question', 'The model’s answers', 'The results from tools'], 2, 'Tool results are usually the biggest part, by far.'],
      steps: [
        {
          h: 'First: cut long results',
          t: 'Most of a long log is boring. Keep the <b>start</b> and the <b>end</b>, and remove the middle. In logs the error is often at the end.',
          see: P.context,
          q: ['Why don’t we keep only the first 200 characters?', ['It is hard to code', 'The error is often at the end', 'The model reads only the end'], 1, 'If you keep only the start, you throw away the most important line.'],
        },
        {
          h: 'Second: don’t change the beginning',
          t: ['The API can {{cache}} the start of your request: the tool list and the {{system prompt|instructions}}. A cached part is much cheaper to read again.', 'But it only works if the start is <b>exactly the same</b> each time. One changed letter, and everything after it costs the full price again.'],
          see: { type: 'two', a: { h: 'Breaks the cache', tone: 'bad', items: ['“Today is 14:03:22” at the top', 'Tools in a different order', 'Editing old messages'] }, b: { h: 'Keeps the cache', tone: 'good', items: ['Fixed instructions at the top', 'Tools always in the same order', 'New things only at the end'] } },
          q: ['You want to tell the model the current time. Where do you put it?', ['In the list of tools', 'Near the end, in the newest message', 'At the very top, inside the system prompt, so it is always seen'], 1, 'New things go to the end. Then the start stays the same and stays cheap.'],
        },
        {
          h: 'Third: summarise the old part',
          t: ['For very long runs, replace the old steps with a short summary. This is called <b>compaction</b>. Keep four things: the goal, what is done, what you learned, what is left.', 'The Claude API can do this for you. If you do it yourself, start a new conversation from the summary. Don’t edit old messages: newer models can refuse a changed history.'],
          see: { type: 'play', id: 'compaction-play', try: 'compare the strategies. Is the goal still there at the end?' },
          q: ['What must never get lost in the summary?', ['The goal', 'The greeting', 'The full log file'], 0, 'Without the goal, the agent works hard on the wrong thing.'],
        },
      ],
      say: ['Your agent gets slow after 20 steps. What do you try, and in which order?', 'First I shorten long tool results. Then I keep the start of the request the same, so the cache works. For very long runs, I summarise the old steps and keep the goal.'],
      do: { t: 'Press ✏️ Edit and set <code>LIMIT</code> to 20. Is the error message still there? Find a good limit for this log.', code: P.context.c, run: true, done: 'you found a limit that is short but still shows the error.' },
      recap: ['Cut long tool results: keep the start and the end.', 'Never change the beginning of the request. Add new things at the end.', 'For long runs, summarise the old steps, and keep the goal.'],
      hi: 'सबसे ज़्यादा जगह टूल के लंबे नतीजे लेते हैं — शुरू और अंत रखें, बीच हटाएँ। अनुरोध की शुरुआत कभी न बदलें, ताकि कैश काम करे। बहुत लंबे रन में पुराने कदमों का सारांश बनाएँ, पर लक्ष्य ज़रूर रखें।',
    },
  ]);
})(window.SD);
