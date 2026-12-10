-- condition.sos_rating menyimpan eval SOS kanonik (Urgent, Attention, Normal), bukan hanya A/B/C.
ALTER TABLE `condition` MODIFY `sos_rating` VARCHAR(25) NULL;
