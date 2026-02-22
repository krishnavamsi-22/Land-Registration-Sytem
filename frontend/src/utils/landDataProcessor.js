import { ethers } from 'ethers';

export const processLandData = (land) => {
  return {
    id: Number(land[0]),
    owner: land[1],
    location: land[2],
    area: Number(land[3]),
    documentHash: land[4],
    status: Number(land[5]),
    price: land[6] ? ethers.formatEther(land[6]) : '0',
    buyer: land[7],
    registrationTime: Number(land[8]),
    landUseType: Number(land[9] || 0),
    verificationExpiry: Number(land[10] || 0),
    stampDuty: (land[11] || 0n).toString(),
    registrationFee: (land[12] || 0n).toString(),
    feePaid: land[13] !== undefined ? land[13] : false
  };
};
