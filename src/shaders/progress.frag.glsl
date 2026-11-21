vec4 applyProgressShader(
	vec4 color,
	vec2 uv,
	float value,
	float direction,
	vec3 fillColor,
	float fillOpacity
) {
	float axis = direction < 0.5 ? uv.x : uv.y;
	float edge = max( fwidth( axis ), 0.001 );
	float fill = 1.0 - smoothstep( value - edge, value + edge, axis );
	float amount = fill * clamp( fillOpacity, 0.0, 1.0 );
	return vec4( mix( color.rgb, fillColor, amount ), color.a );
}
