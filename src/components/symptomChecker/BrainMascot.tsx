import React from 'react';
import Svg, {Circle, Path, Rect} from 'react-native-svg';

// Doctor and stethoscope icon, based on the symptom checker artwork.
export default function BrainMascot({size = 32}: {size?: number}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessible={false}>
      <Path d="M3 60V50c0-8 6-13 14-13h10c8 0 14 5 14 13v10z" fill="#BBD4FB" stroke="#4385E2" strokeWidth={2} />
      <Path d="M15 38l7 10 7-10-2-4H17z" fill="#FFFFFF" stroke="#4385E2" strokeWidth={2} />
      <Rect x={9} y={15} width={26} height={22} rx={11} fill="#FFD5D2" stroke="#4385E2" strokeWidth={2} />
      <Circle cx={9} cy={25} r={4} fill="#FFD5D2" stroke="#4385E2" strokeWidth={2} />
      <Circle cx={35} cy={25} r={4} fill="#FFD5D2" stroke="#4385E2" strokeWidth={2} />
      <Path d="M8 21V9l8-5h15l5 7v10l-5-4H13z" fill="#537ED8" stroke="#4385E2" strokeWidth={2} strokeLinejoin="round" />
      <Circle cx={17} cy={25} r={1.3} fill="#354C83" />
      <Circle cx={27} cy={25} r={1.3} fill="#354C83" />
      <Path d="M19 30c2 2 4 2 6 0" fill="none" stroke="#D87B88" strokeWidth={1.5} strokeLinecap="round" />
      <Path d="M14 42v5c0 6 4 10 9 10s9-4 9-10v-5" fill="none" stroke="#5677CE" strokeWidth={2} />
      <Circle cx={34} cy={49} r={10} fill="#EFF5FF" stroke="#5677CE" strokeWidth={2} />
      <Circle cx={34} cy={49} r={6.5} fill="#FFD5E1" stroke="#E889B8" strokeWidth={1.5} />
      <Path d="M34 45.5v7M30.5 49h7" stroke="#E889B8" strokeWidth={2} strokeLinecap="round" />
      <Circle cx={53} cy={11} r={9} fill="#E6F6FF" stroke="#4385E2" strokeWidth={2} />
      <Path d="M53 5v6h5" fill="none" stroke="#F18A9E" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
