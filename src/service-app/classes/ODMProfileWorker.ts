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

import { SysFsPropertyString, SysFsPropertyStringList } from '../../common/classes/SysFsProperties';
import type { ITccODMProfile } from '../../common/models/TccProfile';
import { DaemonWorker } from './DaemonWorker';
import type { CapyControlCenterDaemon } from './CapyControlCenterDaemon';

export class ODMProfileWorker extends DaemonWorker {
    private static platformProfile: SysFsPropertyString = new SysFsPropertyString(
        '/sys/firmware/acpi/platform_profile',
    );
    private static platformProfileChoices: SysFsPropertyStringList = new SysFsPropertyStringList(
        '/sys/firmware/acpi/platform_profile_choices',
    );

    constructor(tccd: CapyControlCenterDaemon) {
        super(10000, 'ODMProfileWorker', tccd);
    }

    public async onStart(): Promise<void> {
        if (
            ODMProfileWorker.platformProfile.isAvailable() &&
            ODMProfileWorker.platformProfileChoices.isAvailable()
        ) {
            console.log('ODMProfileWorker: Platform profile available');
            this.ODM(ODMProfileWorker.platformProfile, ODMProfileWorker.platformProfileChoices);
        } else {
            console.log('ODMProfileWorker: No platform profile interface available');
        }
    }

    public async onWork(): Promise<void> {}

    public async onExit(): Promise<void> {}

    public ODM(platformProfile: SysFsPropertyString, platformProfileChoices: SysFsPropertyStringList): void {
        const availableProfiles: string[] = platformProfileChoices.readValueNT();
        this.tccd.dbusData.odmProfilesAvailable = availableProfiles;

        const chosenODMProfileName: string = this.getODMProfileName();
        if (availableProfiles.includes(chosenODMProfileName)) {
            platformProfile.writeValue(chosenODMProfileName);
        }
    }

    private getODMProfileName(): string {
        const odmProfileSettings: ITccODMProfile = this.activeProfile.odmProfile;
        let chosenODMProfileName: string;
        if (odmProfileSettings !== undefined) {
            chosenODMProfileName = odmProfileSettings.name;
        }
        return chosenODMProfileName;
    }

    public static getDefaultODMPerformanceProfile(): string {
        if (
            ODMProfileWorker.platformProfile.isAvailable() &&
            ODMProfileWorker.platformProfileChoices.isAvailable()
        ) {
            const availableProfiles: string[] = ODMProfileWorker.platformProfileChoices.readValueNT();
            if (availableProfiles !== undefined && availableProfiles?.length > 0) {
                return availableProfiles[availableProfiles?.length - 1];
            }
        }
        return '';
    }

    public static getAvailableODMPerformanceProfiles(): string[] {
        if (
            ODMProfileWorker.platformProfile.isAvailable() &&
            ODMProfileWorker.platformProfileChoices.isAvailable()
        ) {
            const availableProfiles: string[] = ODMProfileWorker.platformProfileChoices.readValueNT();
            if (availableProfiles !== undefined) {
                return availableProfiles;
            }
        }

        return [];
    }
}
