/*!
 * Copyright (c) 2019-2026 TUXEDO Computers GmbH <tux@tuxedocomputers.com>
 *
 * This file is part of TUXEDO Control Center.
 *
 * TUXEDO Control Center is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * TUXEDO Control Center is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with TUXEDO Control Center.  If not, see <https://www.gnu.org/licenses/>.
 */

import { SysFsPropertyString, SysFsPropertyStringList } from '../../common/classes/SysFsProperties';
import { TUXEDODevice } from '../../common/models/DefaultProfiles';
import type { ITccODMProfile } from '../../common/models/TccProfile';
import { DaemonWorker } from './DaemonWorker';
import type { TuxedoControlCenterDaemon } from './TuxedoControlCenterDaemon';

export class ODMProfileWorker extends DaemonWorker {
    private static tuxedoPlatformProfile: SysFsPropertyString = new SysFsPropertyString(
        '/sys/bus/platform/devices/tuxedo_platform_profile/platform_profile',
    );
    private static tuxedoPlatformProfileChoices: SysFsPropertyStringList = new SysFsPropertyStringList(
        '/sys/bus/platform/devices/tuxedo_platform_profile/platform_profile_choices',
    );

    private static platformProfile: SysFsPropertyString = new SysFsPropertyString(
        '/sys/firmware/acpi/platform_profile',
    );
    private static platformProfileChoices: SysFsPropertyStringList = new SysFsPropertyStringList(
        '/sys/firmware/acpi/platform_profile_choices',
    );

    constructor(tccd: TuxedoControlCenterDaemon) {
        super(10000, 'ODMProfileWorker', tccd);
    }

    public async onStart(): Promise<void> {
        const dev = this.tccd.identifyDevice();

        if (
            ODMProfileWorker.tuxedoPlatformProfile.isAvailable() &&
            ODMProfileWorker.tuxedoPlatformProfileChoices.isAvailable()
        ) {
            console.log('ODMProfileWorker: Tuxedo platform profile available');
            this.ODM(ODMProfileWorker.tuxedoPlatformProfile, ODMProfileWorker.tuxedoPlatformProfileChoices);
        } else if (
            !ODMProfileWorker.hasQuirkNoPlatformProfile(dev) &&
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

    private static hasQuirkNoPlatformProfile(dev: TUXEDODevice): boolean {
        const quirkNoPlatformProfile = [TUXEDODevice.IBPG10AMD, TUXEDODevice.IBM15A10].includes(dev);

        return quirkNoPlatformProfile;
    }

    public static getDefaultODMPerformanceProfile(dev: TUXEDODevice): string {
        if (
            ODMProfileWorker.tuxedoPlatformProfile.isAvailable() &&
            ODMProfileWorker.tuxedoPlatformProfileChoices.isAvailable()
        ) {
            const availableProfiles: string[] = ODMProfileWorker.tuxedoPlatformProfileChoices.readValueNT();
            if (availableProfiles !== undefined && availableProfiles?.length > 0) {
                return availableProfiles[availableProfiles?.length - 1];
            }
        } else if (
            !ODMProfileWorker.hasQuirkNoPlatformProfile(dev) &&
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

    public static getAvailableODMPerformanceProfiles(dev: TUXEDODevice): string[] {
        if (
            ODMProfileWorker.tuxedoPlatformProfile.isAvailable() &&
            ODMProfileWorker.tuxedoPlatformProfileChoices.isAvailable()
        ) {
            const availableProfiles: string[] = ODMProfileWorker.tuxedoPlatformProfileChoices.readValueNT();
            if (availableProfiles !== undefined) {
                return availableProfiles;
            }
        } else if (
            !ODMProfileWorker.hasQuirkNoPlatformProfile(dev) &&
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
