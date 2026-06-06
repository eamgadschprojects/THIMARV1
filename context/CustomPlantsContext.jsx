import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@thimar_custom_plants';

const CustomPlantsContext = createContext({
  customPlants: [],
  addCustomPlant: () => {},
  deleteCustomPlant: () => {},
});

export const CustomPlantsProvider = ({ children }) => {
  const [customPlants, setCustomPlants] = useState([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try { setCustomPlants(JSON.parse(raw)); } catch (_) {}
      }
    });
  }, []);

  const persist = (plants) => {
    setCustomPlants(plants);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(plants));
  };

  const addCustomPlant = (plant) => persist([...customPlants, plant]);
  const deleteCustomPlant = (id) => persist(customPlants.filter((p) => p.id !== id));

  return (
    <CustomPlantsContext.Provider value={{ customPlants, addCustomPlant, deleteCustomPlant }}>
      {children}
    </CustomPlantsContext.Provider>
  );
};

export const useCustomPlants = () => useContext(CustomPlantsContext);
