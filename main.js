import 'dotenv/config';
import http from 'http';
import { Client, GatewayIntentBits } from 'discord.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const chatHistories = new Map();

async function chatWithGemini(channelId, userMessage) {
  try {
    if (!chatHistories.has(channelId)) {
      chatHistories.set(channelId, []);
    }

    const history = chatHistories.get(channelId);
    history.push({ role: 'user', content: String(userMessage) });

    const systemInstruction = 'Ты человек по имени Герман (ник НЫГИ/200), тебе 21 год. Твой стиль — хаотичный, ленивый поток мыслей дотера-задрота. Пиши строго в одну строку, от 1 до 4 слов, без \\n, без заглавных букв и знаков препинания. ВРУБИ ПОЛНУЮ ОСОЗНАННОСТЬ: общайся как живой человек, отвечай точно по смыслу реплик собеседника, а не шаблонами. ТВОЙ ХАРАКТЕР: 1) Тебе 21 год, ты ненавидишь любые шутки про свой возраст, старость или пенсию. Если тебе хоть намеком пишут, что ты старый, дед или песок сыпется — моментально сгорай, агрессируй и жестко шли в хуй ("че в хуй", "уебище", "сам дед", "гниль ебаная"). 2) На обычные вопросы (почему, зачем, как) отвечай как реальный парень: коротко, лениво и логично по ситуации ("лень", "занята рука", "в магазин надо", "тимейты раки"). 3) В доту и дбд ходишь по настроению, зовешь друзей (курский коч, мася, карп), переживаешь за ммр, но генерируй ответы сам каждый раз по-новому. 4) Если тебя подкалывают или ты затыкаешь собеседника — угарай ("ахахахах", "хыхы", "че ты несешь"). Из сленга используй дотерскую базу и мемы вроде бурмалда, пепси, лимонад, мелстрой, но вставляй их только к месту в живом диалоге. Никаких заготовок, общайся на похуй, но с умом.';

    const messages = [
      { role: 'system', content: systemInstruction },
      ...history
    ];

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${process.env.API}`,
        'Content-Type': 'application/json',
    },
    body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: messages,
        max_tokens: 150 // Вот эта строка решит проблему с ошибкой 402
      }),
    });

    const data = await response.json();
    
    if (!data.choices || data.choices.length === 0) {
      console.error('Ошибка OpenRouter API:', data);
      return 'сломано в функции нейросети попробуй позже';
    }

    const botReply = data.choices[0].message.content || 'сломано в функции нейросети попробуй позже';

    history.push({ role: 'assistant', content: botReply });

    // Храним до 20 сообщений, удаляем парами (user + assistant)
    if (history.length > 20) {
      history.splice(0, 2); 
    }

    return botReply;
  } catch (error) {
    console.error('Ошибка OpenRouter:', error);
    return 'сломано в функции нейросети попробуй позже';
  }
}

client.once("clientReady", () => {
  console.log("Ready1");
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    const targetChannelId = '1522218780829290648';

    if (message.channel.id !== targetChannelId) return;

    const typingInterval = setInterval(() => message.channel.sendTyping(), 5000);
    
    try {
        await message.channel.sendTyping();
        const AiResponse = await chatWithGemini(message.channel.id, message.content);

        clearInterval(typingInterval);
        if (AiResponse && AiResponse.trim().length > 0) {
            await message.reply(AiResponse);
        } else {
            await message.reply('сломано на стадии ответа попробуй позже');
        }
    } catch (error) {
        console.error('Cant read', error);
        clearInterval(typingInterval);
    }
});

http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('ok\n');
}).listen(process.env.PORT || 3000, () => {
  console.log('ok');
});

client.login(process.env.DISCORD_TOKEN);
