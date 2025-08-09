import axios from 'axios';
import { toast } from 'react-toastify';
import OpenAI from 'openai';

const openai = new OpenAI({
    apiKey: process.env.REACT_APP_OPENAI_API_KEY,
    dangerouslyAllowBrowser: true,
});

export const generateTaaskSummary = async (taskId) => {
    try {
        const res = await axios.get(`/api/tasks/${taskId}`);
        const task = res.data;

        const prompt = `Summarize this task in a concise way, highlighting the key points: 
        Title: ${task.title}
        Description: ${task.description || 'No description provided.'}
        Priority: ${task.priority}
        Due Date: ${task.dueDate || 'No due date set.'}
        Assignees: ${task.assignedTo?.length > 0 ? task.assignedTo.map(u => u.name).join(', ') : 'Unassigned'}
        Attachments: ${task.attachments?.length > 0 ? task.attachments.length + ' files' : 'No attachments'}`;

        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 150,
        });

        return response.choices[0].message.content;
    } catch (error) {
        toast.error('Failed to generate task summary.');
        console.error(error);
        return null;
    }
};

export const predictTaskCompletion = async (taskId) => {
    try {
        const res = await axios.get(`/api/tasks/${taskId}`);
        const task = res.data;

        const prompt = `Predict the likelihood of completion of this task on time (high, medium, low) based on the following details and suggest any improvements:
        Title: ${task.title}
        Description: ${task.description || 'No description provided.'}
        Priority: ${task.priority}
        Due Date: ${task.dueDate || 'No due date set.'}
        Created: ${task.createdAt}
        Current Status: ${task.column.title}`;

        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 150,
        });

        return response.choices[0].message.content;
    } catch (error) {
        toast.error('Failed to predict task completion.');
        console.error(error);
        return null;
    }
};