'use client'

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

let timeoutId: NodeJS.Timeout;

const IdleTimer = () => {
    const router = useRouter();
    const timeoutDuration = 15 * 60 * 1000; // 1 minute in milliseconds

    const [isIdle, setIsIdle] = useState(false); // To track if the user is idle

    // Function to reset the idle timer
    const resetTimer = () => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => handleTimeout(), timeoutDuration);
        setIsIdle(false); // Reset the idle state
    };

    // Function to handle timeout (idle user)
    const handleTimeout = () => {
        // Check if the user is logged out (no token)
        const token = localStorage.getItem('token')

        if (!token) {
            // console.log("User is logged out, skipping idle timeout actions.");
            return; // If no token is found, do nothing (user is logged out)
        }

        setIsIdle(true); // Mark the user as idle
        alert('You have been inactive for 1 minute. You will be logged out.');

        // Optionally clear auth tokens here
        localStorage.removeItem('token')
        localStorage.removeItem('username')
        localStorage.removeItem('role')

        // Redirect the user to the login page or log out
        router.push('/auth/sign-in');
    };

    useEffect(() => {
        // Event listeners for mouse and keyboard activities
        const activityEvents = ['mousemove', 'keydown', 'scroll', 'touchstart']; // Added 'scroll' and 'touchstart' for better coverage
        activityEvents.forEach(event =>
            window.addEventListener(event, resetTimer)
        );

        // Start the timer
        resetTimer();

        // Cleanup event listeners and timeout on component unmount
        return () => {
            clearTimeout(timeoutId);
            activityEvents.forEach(event =>
                window.removeEventListener(event, resetTimer)
            );
        };
    }, []);

    return null; // No UI is rendered for the IdleTimer component
};

export default IdleTimer;
