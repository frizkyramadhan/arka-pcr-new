-- Nomor WO SAP pada SOS dan Inspection. Nullable: record lama tetap valid tanpa WO.

ALTER TABLE `sos`
    ADD COLUMN `wo_no` VARCHAR(30) NULL,
    ADD INDEX `sos_wo_no_idx`(`wo_no`);

ALTER TABLE `inspection`
    ADD COLUMN `wo_no` VARCHAR(30) NULL,
    ADD INDEX `inspection_wo_no_idx`(`wo_no`);
