vec4 applyCustomShader( vec4 color, vec2 uv ) {
	vec2 centered = uv - 0.5;
	float radius = length( centered );
	float edgeDistance = min( min( uv.x, 1.0 - uv.x ), min( uv.y, 1.0 - uv.y ) );
	float edge = 1.0 - smoothstep( 0.015, 0.13, edgeDistance );
	float waveA = sin( radius * 54.0 - u_localTime * 5.2 );
	float waveB = sin( ( uv.x + uv.y ) * 31.0 + u_localTime * 3.6 );
	float caustic = pow( max( 0.0, waveA * 0.56 + waveB * 0.44 ), 3.0 );
	float foam = edge * smoothstep( 0.2, 0.92, waveA * 0.5 + 0.5 );
	vec3 deepWater = vec3( 0.01, 0.24, 0.72 );
	vec3 foamColor = vec3( 0.45, 0.95, 1.0 );

	color.rgb = mix( color.rgb, color.rgb + deepWater * 0.42, edge * 0.55 );
	color.rgb += foamColor * ( foam * 0.72 + caustic * edge * 0.24 );
	color.a = max( color.a, foam * 0.82 );
	return color;
}
