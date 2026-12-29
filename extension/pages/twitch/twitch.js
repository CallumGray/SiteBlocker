document.addEventListener('DOMContentLoaded', function()
{
    const twitchInput = document.getElementById('twitchInput');
    const twitchSave = document.getElementById('twitchSave');
    const twitchLoad = document.getElementById('twitchLoad');
    const twitchFileInput = document.getElementById('twitchFileInput');
    const statusMessage = document.getElementById('statusMessage');

    function loadTwitch()
    {
        chrome.runtime.sendMessage({ action: 'load' }, (response) =>
        {
            const loadedData = response ? response.data : [];
            const twitch = 'twitch' in loadedData ? loadedData['twitch'] : [];
            if (twitch.length > 0) twitchInput.value = twitch.join('\n');
        });
    }

    function saveTwitch()
    {
        const twitch = twitchInput.value
            .split('\n')
            .map(site => site.trim())
            .filter(site => site !== '');

        chrome.runtime.sendMessage({action: 'save', key: 'twitch', data: twitch}, (response) =>
        {
            if (response && response.success) showMessage('Twitch whitelist saved!', 'success');
            else showMessage('Womp womp! Error updating Twitch whitelist.', 'error');
        });
    }

    twitchSave.addEventListener('click', function() {saveTwitch();});
    twitchLoad.addEventListener('click', function() {twitchFileInput.click();});

    twitchFileInput.addEventListener('change', function(event)
    {
        const file = event.target.files[0];
        if (file && file.type === 'text/plain')
        {
            const reader = new FileReader();
            reader.onload = function(e)
            {
                twitchInput.value = e.target.result;
                saveTwitch();
            };
            reader.readAsText(file);
        }
        else
        {
            showMessage('Please select a text file (.txt)', 'error');
        }
    });

    // Box that says 'Twitch Saved'
    function showMessage(message, type)
    {
        statusMessage.textContent = message;
        statusMessage.className = `status ${type}`;
        statusMessage.style.display = 'block';

        setTimeout(() => {
            statusMessage.style.display = 'none';
        }, 3000);
    }

    loadTwitch();
});