import IDomStorage from '@stag-org/unblocked-specification/agent/browser/IDomStorage';
import { ICookie } from '@stag-org/unblocked-specification/agent/net/ICookie';
import IDeviceProfile from '@stag-org/unblocked-specification/plugin/IDeviceProfile';
import IGeolocation from '@stag-org/unblocked-specification/plugin/IGeolocation';
import IUserAgentOption from '@stag-org/unblocked-specification/plugin/IUserAgentOption';

export default interface IUserProfile {
  cookies?: ICookie[];
  storage?: IDomStorage;
  userAgentString?: string;
  userAgent?: IUserAgentOption;
  // need actual user agent details...
  timezoneId?: string;
  locale?: string;
  geolocation?: IGeolocation;
  deviceProfile?: IDeviceProfile;
}
