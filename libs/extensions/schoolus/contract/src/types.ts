// IWithID pairs a stored DBO with the Firestore document id that carries it.
// schoolus DBOs (ISchoolClassDbo, IEnrolmentDbo, …) hold no `id` field of their
// own — the id lives on the document — so read methods surface it via this
// wrapper, mirroring the ecosystem `IIdAndBrief` idiom while keeping the DBO's
// own fields flat for ergonomic template binding.
export type IWithID<T> = T & { readonly id: string };
