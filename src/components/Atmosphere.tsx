import React, { useEffect, useState } from "react"
import { Image } from "react-konva"
import useImage from "use-image";
import { DAY_DURATION, useWorldStore } from "../store/worldStore";

interface Opacities {
    lowerSun: number;
    dark: number;
    stars: number;
    reflections: number;
    riseSun: number;
}

const DEFAULT = {
    lowerSun: 0,
    dark: 0,
    stars: 0,
    reflections: 0,
    riseSun: 0
}

export const Atmosphere = () => {
    const [ opacities, setOpacities ] = useState<Opacities>(DEFAULT);
    const [ lowerSun ] = useImage('/atmosphere/sun_down.png');
    const [ dark ] = useImage('/atmosphere/dark.png');
    const [ stars ] = useImage('/atmosphere/stars.png');
    const [ reflections ] = useImage('/atmosphere/reflections.png');
    const [ riseSun ] = useImage('/atmosphere/sun_rise.png');

    const timeOfDay = useWorldStore(state => state.timeOfDay);

    useEffect(() => {
        let animationFrameId: number;
        const compute = () => {
            const t = timeOfDay();
            const progress = 1 - (t / DAY_DURATION); // 0 to 1
            const angle = progress * 2 * Math.PI;

            // Helper to bound opacity and apply the 0.7 max limit
            const getOpacity = (val: number) => Math.max(0, val) * 0.7;

            /**
             * Logic:
             * 1. Sunrise: Peaks early (e.g., progress 0.2)
             * 2. Sun (Main): Peaks midday (progress 0.5)
             * 3. Reflections: Peaks during late afternoon (progress 0.7)
             * 4. Sunset: Peaks evening (progress 0.8)
             * 5. Night/Stars: Peaks at midnight (progress 0 or 1)
             */

            setOpacities({
                // Peaks at progress 0.2 (Sunrise)
                riseSun: getOpacity(Math.cos(angle - Math.PI * 0.4)),
                
                // Peaks at progress 0.5 (Midday) - Long duration
                // We use a power of 0.5 to "fatten" the curve for a longer day
                lowerSun: getOpacity(Math.pow(Math.max(0, Math.cos(angle - Math.PI)), 0.5)),
                
                // Peaks at progress 0.75 (Late Day/Sunset)
                reflections: getOpacity(Math.pow(Math.max(0, Math.cos(angle - Math.PI * 1.5)), 2)),
                
                // Night and Stars peak at progress 0/1 (Midnight)
                // Using a higher power (e.g., 2) makes the transition "snappier" 
                // so stars don't linger too long into the morning.
                dark: getOpacity(Math.pow(Math.max(0, Math.cos(angle)), 1.5)),
                stars: Math.pow(Math.max(0, Math.cos(angle)), 2)
            });
            animationFrameId = requestAnimationFrame(compute);
        }
        
        animationFrameId = requestAnimationFrame(compute);
        return () => cancelAnimationFrame(animationFrameId);
    }, [timeOfDay]);

    return (
        <React.Fragment>
            <Image image={reflections} opacity={opacities.reflections} />

            <Image image={lowerSun} globalCompositeOperation="multiply" opacity={opacities.lowerSun} />
            <Image image={dark} globalCompositeOperation="multiply" opacity={opacities.dark} />
            <Image image={stars} globalCompositeOperation="multiply" opacity={opacities.stars} />
            <Image image={riseSun} globalCompositeOperation="multiply" opacity={opacities.riseSun} />
        </React.Fragment>
    )
}