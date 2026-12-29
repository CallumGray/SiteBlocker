document.addEventListener('DOMContentLoaded', function()
{
    chrome.runtime.sendMessage({ action: 'load' }, (response) =>
    {
        const loadedData = response ? response.data : [];
        const focus = 'focus' in loadedData ? loadedData['focus'] : '';
        const tasks = 'tasks' in loadedData ? loadedData['tasks'] : [];

        const focusContainer = document.querySelector('.focus-container');
        const focusElement = document.getElementById('focus');
        const tasksListElement = document.getElementById('tasksList');

        if (focus)
        {
            focusElement.textContent = focus.text;
            document.title = focus.text;
            focusContainer.style.cursor = 'pointer';

            if (focus.url)
            {
                focusContainer.addEventListener('click', () => {window.location.href = focus.url;});
                focusElement.style.pointerEvents = 'none';
            }
            else
            {
                focusContainer.addEventListener('click', () => {window.close();});
            }
        }

        tasksListElement.innerHTML = '';

        if (tasks && tasks.length > 0)
        {
            tasks.forEach(task =>
            {
                const taskCard = document.createElement('div');
                taskCard.className = 'task-card';
                taskCard.textContent = task.text;
                taskCard.style.cursor = 'pointer';

                if (task.url)
                {
                    taskCard.addEventListener('click', () => {window.location.href = task.url;});
                }
                else
                {
                   taskCard.addEventListener('click', () => {window.close();});
                }

                tasksListElement.appendChild(taskCard);
            });
        }
    });

    // const duckIcon = document.querySelector('.duck-icon');
    // let isSpinning = false;
    //
    // duckIcon.addEventListener('mouseenter', function() {
    //     if (!isSpinning) {
    //         isSpinning = true;
    //         this.style.animation = 'duckSpin 1s cubic-bezier(0.4, 0, 0.2, 1)';
    //     }
    // });
    //
    // duckIcon.addEventListener('animationend', function(e) {
    //     if (e.animationName === 'duckSpin') {
    //         isSpinning = false;
    //         this.style.animation = 'duckFloat 3s ease-in-out infinite';
    //     }
    // });
});