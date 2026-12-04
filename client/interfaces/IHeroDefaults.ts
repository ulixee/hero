import { IBlockedResourceType, InterceptedResource } from '@stag-org/hero-interfaces/ITabOptions';
import IUserProfile from '@stag-org/hero-interfaces/IUserProfile';

export default interface IHeroDefaults {
  blockedResourceTypes?: IBlockedResourceType[];
  blockedResourceUrls?: (string | RegExp)[];
  interceptedResources?: InterceptedResource[];
  userProfile?: IUserProfile;
  shutdownOnProcessSignals?: boolean;
}
