document.addEventListener('DOMContentLoaded', function()
{
    const blacklistInput = document.getElementById('blacklistInput');
    const blacklistSave = document.getElementById('blacklistSave');
    const blacklistLoad = document.getElementById('blacklistLoad');
    const blacklistFileInput = document.getElementById('blacklistFileInput');
    const statusMessage = document.getElementById('statusMessage');

    function loadBlacklist()
    {
        chrome.runtime.sendMessage({ action: 'load' }, (response) =>
        {
            const loadedData = response ? response.data : [];
            const blacklist = 'blacklist' in loadedData ? loadedData['blacklist'] : [];
            if (blacklist.length > 0) blacklistInput.value = blacklist.join('\n');
        });
    }

    function saveBlacklist()
    {
        const blacklist = blacklistInput.value
            .split('\n')
            .map(site => site.trim())
            .filter(site => site !== '');

        chrome.runtime.sendMessage({action: 'save', key: 'blacklist', data: blacklist}, (response) =>
        {
            if (response && response.success) showMessage('Blacklist saved!', 'success');
            else showMessage('Womp womp! Error updating blacklist.', 'error');
        });
    }

    blacklistSave.addEventListener('click', saveBlacklist);
    blacklistLoad.addEventListener('click', function() {blacklistFileInput.click();});

    blacklistFileInput.addEventListener('change', function(event)
    {
        const file = event.target.files[0];
        if (file && file.type === 'text/plain')
        {
            const reader = new FileReader();
            reader.onload = function(e)
            {
                blacklistInput.value = e.target.result;
                saveBlacklist();
            };
            reader.readAsText(file);
        }
        else
        {
            showMessage('Please select a text file (.txt)', 'error');
        }
    });

    // Box that says 'Blacklist Saved'
    function showMessage(message, type)
    {
        statusMessage.textContent = message;
        statusMessage.className = `status ${type}`;
        statusMessage.style.display = 'block';

        setTimeout(() => {
            statusMessage.style.display = 'none';
        }, 3000);
    }

    loadBlacklist();
});