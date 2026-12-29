document.addEventListener('DOMContentLoaded', function()
{
    const youtubeInput = document.getElementById('youtubeInput');
    const youtubeSave = document.getElementById('youtubeSave');
    const youtubeLoad = document.getElementById('youtubeLoad');
    const youtubeFileInput = document.getElementById('youtubeFileInput');
    const statusMessage = document.getElementById('statusMessage');

    function loadYoutube()
    {
        chrome.runtime.sendMessage({ action: 'load' }, (response) =>
        {
            const loadedData = response ? response.data : [];
            const youtube = 'youtube' in loadedData ? loadedData['youtube'] : [];
            if (youtube.length > 0) youtubeInput.value = youtube.join('\n');
        });
    }

    function saveYoutube()
    {
        const youtube = youtubeInput.value
            .split('\n')
            .map(site => site.trim())
            .filter(site => site !== '');

        chrome.runtime.sendMessage({action: 'save', key: 'youtube', data: youtube}, (response) =>
        {
            if (response && response.success) showMessage('YouTube whitelist saved!', 'success');
            else showMessage('Womp womp! Error updating YouTube whitelist.', 'error');
        });
    }

    youtubeSave.addEventListener('click', function() {saveYoutube();});
    youtubeLoad.addEventListener('click', function() {youtubeFileInput.click();});

    youtubeFileInput.addEventListener('change', function(event)
    {
        const file = event.target.files[0];
        if (file && file.type === 'text/plain')
        {
            const reader = new FileReader();
            reader.onload = function(e)
            {
                youtubeInput.value = e.target.result;
                saveYoutube();
            };
            reader.readAsText(file);
        }
        else
        {
            showMessage('Please select a text file (.txt)', 'error');
        }
    });

    // Box that says 'Youtube Saved'
    function showMessage(message, type)
    {
        statusMessage.textContent = message;
        statusMessage.className = `status ${type}`;
        statusMessage.style.display = 'block';

        setTimeout(() => {
            statusMessage.style.display = 'none';
        }, 3000);
    }

    loadYoutube();
});