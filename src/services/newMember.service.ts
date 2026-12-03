import mongoose from "mongoose";
import User from "../models/users.model.ts";

/** Amr's seeded profile, the centre of the public network. */
const OWNER_USER_ID = process.env.LINKUP_OWNER_USER_ID || "amr-doma";
/** The shared guest account; new members aren't connected to it. */
const GUEST_USER_ID = process.env.LINKUP_GUEST_USER_ID || "linkup-guest";
const EXTRA_CONNECTIONS = 5;

/**
 * Connects a brand-new member to the owner and a few seeded people (accounts on the
 * linkup.demo domain), both ways, so their feed has something in it from the start.
 */
export async function connectNewMember(newId: mongoose.Types.ObjectId): Promise<number> {
  const owner = await User.findOne({ user_id: OWNER_USER_ID }, { _id: 1 }).lean();
  const others = await User.aggregate([
    { $match: { email: /@linkup\.demo$/, user_id: { $nin: [OWNER_USER_ID, GUEST_USER_ID] } } },
    { $sample: { size: EXTRA_CONNECTIONS } },
    { $project: { _id: 1 } },
  ]);
  const peers = [owner?._id, ...others.map((o) => o._id)].filter((id): id is mongoose.Types.ObjectId => !!id && !id.equals(newId));
  if (!peers.length) return 0;
  const date = new Date();
  await User.updateOne(
    { _id: newId },
    {
      $addToSet: {
        connections: { $each: peers.map((_id) => ({ _id, date })) },
        following: { $each: peers },
        followers: { $each: peers },
      },
    }
  );
  await User.updateMany(
    { _id: { $in: peers }, "connections._id": { $ne: newId } },
    { $push: { connections: { _id: newId, date } }, $addToSet: { followers: newId, following: newId } }
  );
  return peers.length;
}
