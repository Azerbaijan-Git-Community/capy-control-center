/*!
 * Copyright (c) 2019-2026 TUXEDO Computers GmbH <tux@tuxedocomputers.com>
 *
 * This file is part of Capy Control Center.
 *
 * Capy Control Center is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Capy Control Center is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Capy Control Center.  If not, see <https://www.gnu.org/licenses/>.
 */

import { execCommandSync } from '../../common/classes/Utils';
import { DaemonListener } from './DaemonListener';
import type { CapyControlCenterDaemon } from './CapyControlCenterDaemon';

export class NVIDIAPowerCTRLListener extends DaemonListener {
    private nvidiaSmiAvailable: boolean = this.checkNvidiaSmiInstalled();

    constructor(tccd: CapyControlCenterDaemon) {
        super(tccd);

        this.init();
    }

    public onActiveProfileChanged(): void {}

    private init(): void {
        if (!this.nvidiaSmiAvailable) {
            console.log('NVIDIAPowerCTRLListener: nvidia-smi not available, skipping');
            this.tccd.dbusData.nvidiaPowerCTRLAvailable = false;
            this.tccd.dbusData.nvidiaPowerCTRLDefaultPowerLimit = -1;
            this.tccd.dbusData.nvidiaPowerCTRLMaxPowerLimit = -1;
            return;
        }

        try {
            const defaultPowerLimit: number = this.getDefaultPowerLimit();
            const maxPowerLimit: number = this.getMaxPowerLimit();

            if (defaultPowerLimit && maxPowerLimit) {
                this.tccd.dbusData.nvidiaPowerCTRLAvailable = true;
                this.tccd.dbusData.nvidiaPowerCTRLDefaultPowerLimit = defaultPowerLimit;
                this.tccd.dbusData.nvidiaPowerCTRLMaxPowerLimit = maxPowerLimit;
            } else {
                this.tccd.dbusData.nvidiaPowerCTRLAvailable = false;
                this.tccd.dbusData.nvidiaPowerCTRLDefaultPowerLimit = -1;
                this.tccd.dbusData.nvidiaPowerCTRLMaxPowerLimit = -1;
            }
        } catch (err: unknown) {
            console.error(`NVIDIAPowerCTRLListener: init failed => ${err}`);
        }
    }

    public getDefaultPowerLimit(): number {
        try {
            const defaultPowerLimit: string = execCommandSync(
                'nvidia-smi --format=csv,noheader,nounits --query-gpu=power.default_limit',
            );

            if (defaultPowerLimit) {
                return Number(defaultPowerLimit);
            }

            console.log('NVIDIAPowerCTRLListener: Default nvidia power limit not available');
            return undefined;
        } catch (err: unknown) {
            console.log(`NVIDIAPowerCTRLListener: getDefaultPowerLimit failed => ${err}`);
            return undefined;
        }
    }

    public getMaxPowerLimit(): number {
        try {
            const maxPowerLimit: string = execCommandSync(
                'nvidia-smi --format=csv,noheader,nounits --query-gpu=power.max_limit',
            );

            if (maxPowerLimit) {
                return Number(maxPowerLimit);
            }

            console.log('NVIDIAPowerCTRLListener: Maximum nvidia power limit not available');
            return undefined;
        } catch (err: unknown) {
            console.log(`NVIDIAPowerCTRLListener: getMaxPowerLimit failed => ${err}`);
            return undefined;
        }
    }

    private checkNvidiaSmiInstalled(): boolean {
        try {
            const stdout: string = execCommandSync('which nvidia-smi');
            return stdout?.trim()?.length > 0;
        } catch (err: unknown) {
            console.error(`NVIDIAPowerCTRLListener: checkNvidiaSmiInstalled failed => ${err}`);
            return false;
        }
    }
}
