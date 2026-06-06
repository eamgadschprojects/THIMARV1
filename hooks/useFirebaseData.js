import { useState, useEffect, useRef } from 'react';
import { subscribeToPath, DB_PATHS } from '../services/firebase';

/**
 * Subscribes to all sensor/pump paths in real-time.
 * Returns { data, lastUpdated } where any unresolved path is null.
 */
const useFirebaseData = () => {
  const [data, setData] = useState({
    ph: null,
    tds: null,
    float: null,
    temperature: null,
    pump1: null,
    pump2: null,
    pump3: null,
  });
  const [lastUpdated, setLastUpdated] = useState({});
  const unsubscribersRef = useRef([]);

  useEffect(() => {
    const updateField = (key) => (value) => {
      setData((prev) => ({ ...prev, [key]: value }));
      setLastUpdated((prev) => ({ ...prev, [key]: new Date() }));
    };

    const paths = [
      { key: 'ph', path: DB_PATHS.PH },
      { key: 'tds', path: DB_PATHS.TDS },
      { key: 'float', path: DB_PATHS.FLOAT },
      { key: 'temperature', path: DB_PATHS.TEMPERATURE },
      { key: 'pump1', path: DB_PATHS.PUMP1 },
      { key: 'pump2', path: DB_PATHS.PUMP2 },
      { key: 'pump3', path: DB_PATHS.PUMP3 },
    ];

    unsubscribersRef.current = paths.map(({ key, path }) =>
      subscribeToPath(path, updateField(key))
    );

    return () => {
      unsubscribersRef.current.forEach((fn) => fn());
    };
  }, []);

  return { data, lastUpdated };
};

/**
 * Subscribes to a single Firebase path.
 */
export const useSinglePath = (path) => {
  const [value, setValue] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    const unsub = subscribeToPath(path, (v) => {
      setValue(v);
      setLastUpdated(new Date());
    });
    return unsub;
  }, [path]);

  return { value, lastUpdated };
};

/**
 * Subscribes to the events log path.
 */
export const useEvents = () => {
  const [events, setEvents] = useState(null);

  useEffect(() => {
    const unsub = subscribeToPath(DB_PATHS.EVENTS, (val) => {
      if (val && typeof val === 'object') {
        const list = Object.entries(val)
          .map(([id, ev]) => ({ id, ...ev }))
          .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setEvents(list);
      } else {
        setEvents([]);
      }
    });
    return unsub;
  }, []);

  return events;
};

/**
 * Subscribes to sensor status paths.
 */
export const useSensorStatus = () => {
  const [statuses, setStatuses] = useState({
    ph: null,
    tds: null,
    float: null,
    temperature: null,
  });

  useEffect(() => {
    const update = (key) => (val) =>
      setStatuses((prev) => ({ ...prev, [key]: val }));

    const unsubs = [
      subscribeToPath(`${DB_PATHS.SENSOR_STATUS}/ph`, update('ph')),
      subscribeToPath(`${DB_PATHS.SENSOR_STATUS}/tds`, update('tds')),
      subscribeToPath(`${DB_PATHS.SENSOR_STATUS}/float`, update('float')),
      subscribeToPath(`${DB_PATHS.SENSOR_STATUS}/temperature`, update('temperature')),
    ];
    return () => unsubs.forEach((fn) => fn());
  }, []);

  return statuses;
};

export default useFirebaseData;
