const startButton = document.getElementById('startButton');
const recordingControls = document.getElementById('recordingControls');
const discardButton = document.getElementById('discardButton');
const pauseButton = document.getElementById('pauseButton');
const finishButton = document.getElementById('finishButton');
const textOutput = document.getElementById('textOutput');
const statusDiv = document.getElementById('status');
const recordingIndicator = document.getElementById('recordingIndicator');
const copyButton = document.getElementById('copyButton');
const clearButton = document.getElementById('clearButton');

// Check if browser supports speech recognition
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
    statusDiv.textContent = '❌ Your browser does not support speech recognition. Please use Chrome, Edge, or Safari.';
    statusDiv.className = 'status error';
    startButton.disabled = true;
} else {
    const recognition = new SpeechRecognition();
    let isRecording = false;
    let isPaused = false;
    let finalTranscript = ''; // Accumulated final transcript across all recognition sessions
    let sessionFinalTranscript = ''; // Final transcript for current session only

    // Configure speech recognition
    recognition.continuous = true; // Continue listening
    recognition.interimResults = true; // Show interim results
    recognition.lang = 'en-US'; // Set language (can be changed)

    // Event handler for when speech is recognized
    recognition.onresult = (event) => {
        let interimTranscript = '';
        let currentSessionFinal = '';
        
        // Process all results from the current session
        // event.resultIndex tells us where new results start
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                // Add to current session's final transcript
                currentSessionFinal += transcript + ' ';
            } else {
                // Collect interim results
                interimTranscript += transcript;
            }
        }
        
        // If resultIndex is 0, recognition restarted - preserve accumulated finalTranscript
        if (event.resultIndex === 0) {
            // New session started - update session transcript but keep accumulated finalTranscript
            sessionFinalTranscript = currentSessionFinal;
        } else {
            // Continue current session - append to session transcript
            sessionFinalTranscript += currentSessionFinal;
        }
        
        // Combine accumulated final transcript with current session's final transcript
        const combinedFinalTranscript = finalTranscript + sessionFinalTranscript;
        
        console.log('finalTranscript (accumulated):', finalTranscript, 
                   'sessionFinalTranscript:', sessionFinalTranscript,
                   'combinedFinal:', combinedFinalTranscript,
                   'interimTranscript:', interimTranscript,
                   'resultIndex:', event.resultIndex);
        
        // Update textarea with combined final and interim results
        textOutput.value = combinedFinalTranscript + interimTranscript;
        
        // Update status
        if (interimTranscript) {
            statusDiv.textContent = '🎙️ Listening... (interim results shown)';
            statusDiv.className = 'status listening';
        } else if (combinedFinalTranscript) {
            statusDiv.textContent = '🎙️ Recording... (final results captured)';
            statusDiv.className = 'status listening';
        }
    };

    // Event handler for errors
    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        
        if (event.error === 'no-speech') {
            statusDiv.textContent = '⚠️ No speech detected. Please try again.';
            statusDiv.className = 'status warning';
        } else if (event.error === 'not-allowed') {
            statusDiv.textContent = '❌ Microphone access denied. Please allow microphone access and try again.';
            statusDiv.className = 'status error';
            isRecording = false;
            updateButtonStates();
        } else {
            statusDiv.textContent = `❌ Error: ${event.error}`;
            statusDiv.className = 'status error';
        }
    };

    // Event handler for when speech recognition starts
    recognition.onstart = () => {
        statusDiv.textContent = '🎙️ Recording started. Speak now...';
        statusDiv.className = 'status listening';
        isRecording = true;
        isPaused = false;
        showRecordingControls();
        showRecordingIndicator();
    };

    // Event handler for when speech recognition ends
    recognition.onend = () => {
        if (isRecording && !isPaused) {
            // Save current session's final transcript to accumulated transcript
            // This preserves text when recognition restarts
            if (sessionFinalTranscript.trim()) {
                finalTranscript += sessionFinalTranscript;
                sessionFinalTranscript = ''; // Reset session transcript
            }
            
            // If it ended unexpectedly while still supposed to be recording, restart
            try {
                // Small delay to ensure the previous session fully ends
                setTimeout(() => {
                    if (isRecording && !isPaused) {
                        recognition.start();
                    }
                }, 100);
            } catch (error) {
                // If restart fails, stop recording
                isRecording = false;
                showStartButton();
                hideRecordingIndicator();
                statusDiv.textContent = '✅ Recording stopped.';
                statusDiv.className = 'status stopped';
            }
        }
    };

    // Start button click event listener
    startButton.addEventListener('click', () => {
        finalTranscript = ''; // Reset accumulated transcript
        sessionFinalTranscript = ''; // Reset session transcript
        textOutput.value = ''; // Clear textarea
        statusDiv.textContent = '🎙️ Starting recording...';
        statusDiv.className = 'status listening';
        
        try {
            recognition.start();
        } catch (error) {
            console.error('Error starting recognition:', error);
            statusDiv.textContent = '❌ Error starting recording. Please try again.';
            statusDiv.className = 'status error';
        }
    });

    // Discard button click event listener
    discardButton.addEventListener('click', () => {
        isRecording = false;
        isPaused = false;
        recognition.stop();
        finalTranscript = '';
        sessionFinalTranscript = '';
        textOutput.value = '';
        showStartButton();
        hideRecordingIndicator();
        statusDiv.textContent = '❌ Recording discarded.';
        statusDiv.className = 'status stopped';
    });

    // Pause button click event listener
    pauseButton.addEventListener('click', () => {
        if (isPaused) {
            // Resume recording - save session transcript before resuming
            if (sessionFinalTranscript.trim()) {
                finalTranscript += sessionFinalTranscript;
                sessionFinalTranscript = '';
            }
            
            try {
                recognition.start();
                isPaused = false;
                pauseButton.innerHTML = '<span class="icon">⏸</span> Pause';
                statusDiv.textContent = '🎙️ Recording resumed. Speak now...';
                statusDiv.className = 'status listening';
                showRecordingIndicator();
            } catch (error) {
                console.error('Error resuming recognition:', error);
            }
        } else {
            // Pause recording - save session transcript before pausing
            if (sessionFinalTranscript.trim()) {
                finalTranscript += sessionFinalTranscript;
                sessionFinalTranscript = '';
            }
            
            recognition.stop();
            isPaused = true;
            pauseButton.innerHTML = '<span class="icon">▶</span> Resume';
            statusDiv.textContent = '⏸️ Recording paused. Click Resume to continue.';
            statusDiv.className = 'status warning';
            hideRecordingIndicator();
            
            // Update textarea to show only final transcript (no interim)
            textOutput.value = finalTranscript.trim();
        }
    });

    // Finish button click event listener
    finishButton.addEventListener('click', () => {
        isRecording = false;
        isPaused = false;
        recognition.stop();
        
        // Save any remaining session transcript to accumulated transcript
        if (sessionFinalTranscript.trim()) {
            finalTranscript += sessionFinalTranscript;
            sessionFinalTranscript = '';
        }
        
        // Ensure textarea shows the final accumulated transcript (without interim results)
        textOutput.value = finalTranscript.trim();
        
        showStartButton();
        hideRecordingIndicator();
        statusDiv.textContent = '✅ Recording finished. You can now edit the text.';
        statusDiv.className = 'status stopped';
    });

    // Copy button click event listener
    copyButton.addEventListener('click', () => {
        const textToCopy = textOutput.value.trim();
        if (textToCopy) {
            navigator.clipboard.writeText(textToCopy).then(() => {
                // Show temporary feedback
                const originalText = copyButton.innerHTML;
                copyButton.innerHTML = '<span class="icon">✓</span> Copied!';
                copyButton.style.background = 'linear-gradient(135deg, #66bb6a 0%, #43a047 100%)';
                setTimeout(() => {
                    copyButton.innerHTML = originalText;
                    copyButton.style.background = '';
                }, 2000);
            }).catch(err => {
                console.error('Failed to copy text:', err);
                // Fallback for older browsers
                textOutput.select();
                document.execCommand('copy');
                alert('Text copied to clipboard!');
            });
        } else {
            statusDiv.textContent = '⚠️ No text to copy.';
            statusDiv.className = 'status warning';
            setTimeout(() => {
                statusDiv.textContent = '';
                statusDiv.className = 'status';
            }, 2000);
        }
    });

    // Clear button click event listener
    clearButton.addEventListener('click', () => {
        if (textOutput.value.trim()) {
            if (confirm('Are you sure you want to clear all text?')) {
                textOutput.value = '';
                finalTranscript = '';
                sessionFinalTranscript = '';
                statusDiv.textContent = '🗑️ Text cleared.';
                statusDiv.className = 'status stopped';
                setTimeout(() => {
                    statusDiv.textContent = '';
                    statusDiv.className = 'status';
                }, 2000);
            }
        } else {
            statusDiv.textContent = '⚠️ Text area is already empty.';
            statusDiv.className = 'status warning';
            setTimeout(() => {
                statusDiv.textContent = '';
                statusDiv.className = 'status';
            }, 2000);
        }
    });

    // Function to show start button and hide recording controls
    function showStartButton() {
        startButton.style.display = 'flex';
        recordingControls.style.display = 'none';
    }

    // Function to hide start button and show recording controls
    function showRecordingControls() {
        startButton.style.display = 'none';
        recordingControls.style.display = 'flex';
        pauseButton.innerHTML = '<span class="icon">⏸</span> Pause';
        isPaused = false;
    }

    // Function to show recording indicator
    function showRecordingIndicator() {
        recordingIndicator.style.display = 'flex';
    }

    // Function to hide recording indicator
    function hideRecordingIndicator() {
        recordingIndicator.style.display = 'none';
    }
}