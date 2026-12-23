/* Time-aware timetable calculations shared by route rendering and route selection. */
(function registerRouteTiming(root) {
  const MINUTES_PER_DAY = 24 * 60;

  function getTehranClock(date = new Date(), holidays = []) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    }).formatToParts(date).map(({ type, value }) => [type, value]));
    const dateKey = `${parts.year}-${parts.month}-${parts.day}`;
    const day = new Date(`${dateKey}T12:00:00Z`).getUTCDay();
    return {
      dateKey,
      fraction: (Number(parts.hour) * 60 + Number(parts.minute) + Number(parts.second) / 60) / MINUTES_PER_DAY,
      scheduleType: holidays.includes(dateKey) ? 5 : day === 5 ? 2 : day === 4 ? 1 : 0,
    };
  }

  function getFiniteTimes(values) {
    return Array.isArray(values) ? values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b) : [];
  }

  function firstIndexAtOrAfter(times, time) {
    return times.findIndex((value) => value >= time);
  }

  function getLegCandidates({ lineSchedule, startStation, endStation, scheduleType, earliestBoardingTime }) {
    const candidates = [];
    Object.values(lineSchedule || {}).forEach((branch) => {
      const originSchedules = branch?.[startStation];
      const destinationSchedules = branch?.[endStation];
      if (!originSchedules || !destinationSchedules) return;

      Object.entries(originSchedules).forEach(([serviceKey, originValues]) => {
        if (Number(serviceKey.slice(-1)) !== scheduleType) return;
        const originTimes = Array.isArray(originValues) ? originValues : [];
        const destinationTimes = Array.isArray(destinationSchedules[serviceKey]) ? destinationSchedules[serviceKey] : [];
        if (!originTimes.length || !destinationTimes.length) return;

        // Schedule keys identify a train's origin. A valid direction reaches the
        // end station later than it passes the start station.
        const departureIndex = originTimes.findIndex((time, index) => Number.isFinite(time) &&
          time >= earliestBoardingTime && Number.isFinite(destinationTimes[index]) && destinationTimes[index] > time);
        if (departureIndex < 0) return;
        const departure = originTimes[departureIndex];
        // Timetable arrays retain the position of each train. Selecting the value
        // with the same index prevents an earlier train's late arrival from being
        // mistaken for the train the commuter can actually board.
        const arrival = destinationTimes[departureIndex];
        if (!Number.isFinite(arrival) || arrival <= departure) return;
        candidates.push({ serviceKey, departure, arrival, branch, departureIndex });
      });
    });
    return candidates.sort((a, b) => a.arrival - b.arrival || a.departure - b.departure);
  }

  function calculateTimetableTiming({ segments, schedules, now, scheduleType, transferBufferMinutes = 1, reliabilityBufferMinutes = 0 }) {
    if (!Array.isArray(segments) || !segments.length || !Number.isFinite(now)) return null;

    const legs = [];
    let readyToBoardAt = now;
    for (const segment of segments) {
      const stations = Array.isArray(segment.stations) ? segment.stations : [];
      const startStation = stations[0]?.name;
      const endStation = stations.at(-1)?.name;
      const candidates = getLegCandidates({
        lineSchedule: schedules?.[segment.line],
        startStation,
        endStation,
        scheduleType,
        earliestBoardingTime: readyToBoardAt,
      });
      const leg = candidates[0];
      if (!leg) return null;

      const { branch, departureIndex, ...selected } = leg;
      const stationTimes = stations.map((station) => {
        const values = branch[station.name]?.[leg.serviceKey];
        if (!Array.isArray(values)) return null;
        const time = values[departureIndex];
        return Number.isFinite(time) && time >= leg.departure && time <= leg.arrival ? time : null;
      });
      legs.push({ ...selected, stationTimes, line: segment.line, startStation, endStation });
      readyToBoardAt = leg.arrival + (transferBufferMinutes / MINUTES_PER_DAY);
    }

    const scheduledArrival = legs.at(-1).arrival;
    const reliabilityBuffer = Math.max(0, Number(reliabilityBufferMinutes) || 0);
    const finalArrival = scheduledArrival + (reliabilityBuffer / MINUTES_PER_DAY);
    return {
      legs,
      referenceTime: now,
      departure: legs[0].departure,
      arrival: finalArrival,
      scheduledArrival,
      reliabilityBufferMinutes: reliabilityBuffer,
      firstWaitMinutes: Math.max(0, Math.ceil((legs[0].departure - now) * MINUTES_PER_DAY)),
      estimatedMinutes: Math.max(1, Math.ceil((finalArrival - now) * MINUTES_PER_DAY)),
    };
  }

  root.ISTGAHYAB_ROUTE_TIMING = Object.freeze({ calculateTimetableTiming, getTehranClock });
}(typeof window === "undefined" ? globalThis : window));
