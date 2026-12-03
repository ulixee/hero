import IDnsSettings from '@stag-org/unblocked-specification/agent/net/IDnsSettings';
import IEmulationProfile from '@stag-org/unblocked-specification/plugin/IEmulationProfile';

export default function configureSessionDns(
  emulationProfile: IEmulationProfile,
  settings: IDnsSettings,
): void {
  settings.dnsOverTlsConnection = null;
}
