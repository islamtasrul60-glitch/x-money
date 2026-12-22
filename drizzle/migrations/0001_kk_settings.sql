INSERT INTO settings (key, value) VALUES ('rate', '109'), ('deposit_address', '0xdE891A7d47c00e2a1830fFe34bB0C443381eb731'), ('telegram', 'kkmoneysupport') ON CONFLICT (key) DO NOTHING;
