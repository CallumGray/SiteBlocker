// Popup script for focus management
document.addEventListener('DOMContentLoaded', function()
{
    const focusInput = document.getElementById('focusInput');
    const tasksInput = document.getElementById('tasksInput');
    const focusSave = document.getElementById('focusSave');
    const focusLoad = document.getElementById('focusLoad');
    const focusFileInput = document.getElementById('focusFileInput');
    const statusMessage = document.getElementById('statusMessage');

    function loadFocus()
    {
        chrome.runtime.sendMessage({ action: 'load' }, (response) =>
        {
            const loadedData = response ? response.data : [];

            if ('focus' in loadedData)
            {
                const text = 'text' in loadedData['focus'] ? loadedData['focus']['text'] : '';
                const url = 'url' in loadedData['focus'] ? loadedData['focus']['url'] : '';
                const focus = text.trim() + (url ? ' | ' + url.trim() : '');
                if (focus) focusInput.value = focus;
            }

            const tasks = 'tasks' in loadedData ? loadedData['tasks'] : [];
            const finalTasks = [];

            for(const task of tasks)
            {
                const text = 'text' in task ? task['text'] : '';
                const url = 'url' in task ? task['url'] : '';
                const taskText = text.trim() + (url ? ' | ' + url.trim() : '');
                finalTasks.push(taskText);
            }

            if (finalTasks.length > 0) tasksInput.value = finalTasks.join('\n');
        });
    }

    async function saveFocus()
    {
        const focusParts = focusInput.value.trim().split('|');

        const focus =
            {
                text: focusParts[0].trim(),
                url: focusParts[1] ? focusParts[1].trim() : '' // If no URL provided, use empty string
            };

        const tasks = tasksInput.value
            .split('\n')
            .map(task => task.trim())
            .filter(task => task !== '')
            .map(task =>
            {
                const parts = task.split('|');
                return {
                    text: parts[0].trim(),
                    url: parts[1] ? parts[1].trim() : '' // If no URL provided, use empty string
                };
            });

        chrome.runtime.sendMessage({action: 'save', key: 'focus', data: focus}, (response) =>
        {
            if (response && response.success) showMessage('Focus saved!', 'success'); else showMessage('Womp womp! Error updating focus.', 'error');

            chrome.runtime.sendMessage({action: 'save', key: 'tasks', data: tasks}, (response2) =>
            {
                if (response2 && response2.success) showMessage('Tasks saved!', 'success'); else showMessage('Womp womp! Error updating tasks.', 'error');
            });
        });
    }

    focusSave.addEventListener('click', saveFocus);
    focusLoad.addEventListener('click', function() {focusFileInput.click();});

    focusFileInput.addEventListener('change', function(event)
    {
        const file = event.target.files[0];
        if (file && file.type === 'text/plain')
        {
            const reader = new FileReader();
            reader.onload = function(e)
            {
                const contents = e.target.result.split('\n');
                if (contents.length > 0)
                {
                    focusInput.value = contents[0];
                    tasksInput.value = contents.slice(1).join('\n');
                    saveFocus();
                }
            };
            reader.readAsText(file);
        }
        else
        {
            showMessage('Please select a text file (.txt)', 'error');
        }
    });

    function showMessage(message, type)
    {
        statusMessage.textContent = message;
        statusMessage.className = `status ${type}`;
        statusMessage.style.display = 'block';

        setTimeout(() =>
        {
            statusMessage.style.display = 'none';
        }, 3000);
    }

    loadFocus();
});