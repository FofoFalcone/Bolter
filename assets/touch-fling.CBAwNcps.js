// frontend/scripts/touch-fling.js
/**
* Chrome Android: uno swipe veloce avvia un'inerzia nativa invisibile anche nella direzione bloccata da touch-action,
* e il tocco successivo serve solo a fermarla (niente click). Si annullano i touchmove del trascinamento, solo:
* - nella direzione che il browser non scorre (annullare l'inizio di uno scroll verticale bloccherebbe la pagina);
* - a trascinamento iniziato (entro la soglia del tap cancellerebbe il tap).
* @param {HTMLElement} element  area con touch-action (pan-x, pan-y o none)
* @param {() => boolean} isDragging  true a soglia superata
*/
function preventTouchFling(element, isDragging, signal) {
	let start = null;
	let blocked = null;
	element.addEventListener("touchstart", (event) => {
		const touch = event.touches.length === 1 ? event.touches[0] : null;
		start = touch && {
			x: touch.clientX,
			y: touch.clientY
		};
		const action = getComputedStyle(element).touchAction;
		if (action.includes("none")) blocked = "both";
		else if (action.includes("pan-y") && !action.includes("pan-x")) blocked = "x";
		else if (action.includes("pan-x") && !action.includes("pan-y")) blocked = "y";
		else blocked = null;
	}, {
		passive: true,
		signal
	});
	element.addEventListener("touchmove", (event) => {
		if (!start || !blocked || !event.cancelable || event.touches.length !== 1 || !isDragging()) return;
		const dx = Math.abs(event.touches[0].clientX - start.x);
		const dy = Math.abs(event.touches[0].clientY - start.y);
		if (blocked === "both" || (blocked === "x" ? dx > dy : dy > dx)) event.preventDefault();
	}, {
		passive: false,
		signal
	});
}
export { preventTouchFling as t };

//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidG91Y2gtZmxpbmcuQ0JBd05jcHMuanMiLCJuYW1lcyI6W10sInNvdXJjZXMiOlsiLi4vZnJvbnRlbmQvc2NyaXB0cy90b3VjaC1mbGluZy5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyIvKipcbiAqIENocm9tZSBBbmRyb2lkOiB1bm8gc3dpcGUgdmVsb2NlIGF2dmlhIHVuJ2luZXJ6aWEgbmF0aXZhIGludmlzaWJpbGUgYW5jaGUgbmVsbGEgZGlyZXppb25lIGJsb2NjYXRhIGRhIHRvdWNoLWFjdGlvbixcbiAqIGUgaWwgdG9jY28gc3VjY2Vzc2l2byBzZXJ2ZSBzb2xvIGEgZmVybWFybGEgKG5pZW50ZSBjbGljaykuIFNpIGFubnVsbGFubyBpIHRvdWNobW92ZSBkZWwgdHJhc2NpbmFtZW50bywgc29sbzpcbiAqIC0gbmVsbGEgZGlyZXppb25lIGNoZSBpbCBicm93c2VyIG5vbiBzY29ycmUgKGFubnVsbGFyZSBsJ2luaXppbyBkaSB1bm8gc2Nyb2xsIHZlcnRpY2FsZSBibG9jY2hlcmViYmUgbGEgcGFnaW5hKTtcbiAqIC0gYSB0cmFzY2luYW1lbnRvIGluaXppYXRvIChlbnRybyBsYSBzb2dsaWEgZGVsIHRhcCBjYW5jZWxsZXJlYmJlIGlsIHRhcCkuXG4gKiBAcGFyYW0ge0hUTUxFbGVtZW50fSBlbGVtZW50ICBhcmVhIGNvbiB0b3VjaC1hY3Rpb24gKHBhbi14LCBwYW4teSBvIG5vbmUpXG4gKiBAcGFyYW0geygpID0+IGJvb2xlYW59IGlzRHJhZ2dpbmcgIHRydWUgYSBzb2dsaWEgc3VwZXJhdGFcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHByZXZlbnRUb3VjaEZsaW5nKGVsZW1lbnQsIGlzRHJhZ2dpbmcsIHNpZ25hbCkge1xuICBsZXQgc3RhcnQgPSBudWxsO1xuICBsZXQgYmxvY2tlZCA9IG51bGw7IC8vIGFzc2UgY2hlIGlsIGJyb3dzZXIgbm9uIHNjb3JyZVxuXG4gIGVsZW1lbnQuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndG91Y2hzdGFydCcsXG4gICAgKGV2ZW50KSA9PiB7XG4gICAgICBjb25zdCB0b3VjaCA9IGV2ZW50LnRvdWNoZXMubGVuZ3RoID09PSAxID8gZXZlbnQudG91Y2hlc1swXSA6IG51bGw7XG4gICAgICBzdGFydCA9IHRvdWNoICYmIHsgeDogdG91Y2guY2xpZW50WCwgeTogdG91Y2guY2xpZW50WSB9O1xuICAgICAgY29uc3QgYWN0aW9uID0gZ2V0Q29tcHV0ZWRTdHlsZShlbGVtZW50KS50b3VjaEFjdGlvbjtcbiAgICAgIGlmIChhY3Rpb24uaW5jbHVkZXMoJ25vbmUnKSkgYmxvY2tlZCA9ICdib3RoJztcbiAgICAgIGVsc2UgaWYgKGFjdGlvbi5pbmNsdWRlcygncGFuLXknKSAmJiAhYWN0aW9uLmluY2x1ZGVzKCdwYW4teCcpKSBibG9ja2VkID0gJ3gnO1xuICAgICAgZWxzZSBpZiAoYWN0aW9uLmluY2x1ZGVzKCdwYW4teCcpICYmICFhY3Rpb24uaW5jbHVkZXMoJ3Bhbi15JykpIGJsb2NrZWQgPSAneSc7XG4gICAgICBlbHNlIGJsb2NrZWQgPSBudWxsO1xuICAgIH0sXG4gICAgeyBwYXNzaXZlOiB0cnVlLCBzaWduYWwgfSxcbiAgKTtcblxuICBlbGVtZW50LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3RvdWNobW92ZScsXG4gICAgKGV2ZW50KSA9PiB7XG4gICAgICBpZiAoIXN0YXJ0IHx8ICFibG9ja2VkIHx8ICFldmVudC5jYW5jZWxhYmxlIHx8IGV2ZW50LnRvdWNoZXMubGVuZ3RoICE9PSAxIHx8ICFpc0RyYWdnaW5nKCkpIHJldHVybjtcbiAgICAgIGNvbnN0IGR4ID0gTWF0aC5hYnMoZXZlbnQudG91Y2hlc1swXS5jbGllbnRYIC0gc3RhcnQueCk7XG4gICAgICBjb25zdCBkeSA9IE1hdGguYWJzKGV2ZW50LnRvdWNoZXNbMF0uY2xpZW50WSAtIHN0YXJ0LnkpO1xuICAgICAgaWYgKGJsb2NrZWQgPT09ICdib3RoJyB8fCAoYmxvY2tlZCA9PT0gJ3gnID8gZHggPiBkeSA6IGR5ID4gZHgpKSBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0sXG4gICAgeyBwYXNzaXZlOiBmYWxzZSwgc2lnbmFsIH0sXG4gICk7XG59XG4iXSwibWFwcGluZ3MiOiI7Ozs7Ozs7OztBQVFBLFNBQWdCLGtCQUFrQixTQUFTLFlBQVksUUFBUTtDQUM3RCxJQUFJLFFBQVE7Q0FDWixJQUFJLFVBQVU7Q0FFZCxRQUFRLGlCQUNOLGVBQ0MsVUFBVTtFQUNULE1BQU0sUUFBUSxNQUFNLFFBQVEsV0FBVyxJQUFJLE1BQU0sUUFBUSxLQUFLO0VBQzlELFFBQVEsU0FBUztHQUFFLEdBQUcsTUFBTTtHQUFTLEdBQUcsTUFBTTtFQUFRO0VBQ3RELE1BQU0sU0FBUyxpQkFBaUIsT0FBTyxDQUFDLENBQUM7RUFDekMsSUFBSSxPQUFPLFNBQVMsTUFBTSxHQUFHLFVBQVU7T0FDbEMsSUFBSSxPQUFPLFNBQVMsT0FBTyxLQUFLLENBQUMsT0FBTyxTQUFTLE9BQU8sR0FBRyxVQUFVO09BQ3JFLElBQUksT0FBTyxTQUFTLE9BQU8sS0FBSyxDQUFDLE9BQU8sU0FBUyxPQUFPLEdBQUcsVUFBVTtPQUNyRSxVQUFVO0NBQ2pCLEdBQ0E7RUFBRSxTQUFTO0VBQU07Q0FBTyxDQUMxQjtDQUVBLFFBQVEsaUJBQ04sY0FDQyxVQUFVO0VBQ1QsSUFBSSxDQUFDLFNBQVMsQ0FBQyxXQUFXLENBQUMsTUFBTSxjQUFjLE1BQU0sUUFBUSxXQUFXLEtBQUssQ0FBQyxXQUFXLEdBQUc7RUFDNUYsTUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLFFBQVEsRUFBRSxDQUFDLFVBQVUsTUFBTSxDQUFDO0VBQ3RELE1BQU0sS0FBSyxLQUFLLElBQUksTUFBTSxRQUFRLEVBQUUsQ0FBQyxVQUFVLE1BQU0sQ0FBQztFQUN0RCxJQUFJLFlBQVksV0FBVyxZQUFZLE1BQU0sS0FBSyxLQUFLLEtBQUssS0FBSyxNQUFNLGVBQWU7Q0FDeEYsR0FDQTtFQUFFLFNBQVM7RUFBTztDQUFPLENBQzNCO0FBQ0YifQ==