import { llm } from "../llm";

export const startStreamingLLM = async () => { 
    const stream = await llm.stream('给我讲一个100字以内的笑话');

    for await (const chunk of stream) {
        // 类型检查并处理不同的content格式
        if (typeof chunk.content === 'string') {
            process.stdout.write(chunk.content);
        } else if (Array.isArray(chunk.content)) {
            // 如果是数组，提取每个元素的文本内容
            const textContent = chunk.content
                .map(item => typeof item === 'object' && 'text' in item ? item.text : String(item))
                .join('');
            process.stdout.write(textContent);
        }
    }
    console.log('\n');
};