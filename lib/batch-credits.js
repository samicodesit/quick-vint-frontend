// Capacity is in credits. Preserve group order even when the next pair
// would leave a single credit that could cover a later, cheaper item.
(function (root) {
  function wantsBack(group, includeBack) {
    return includeBack === true && group.length <= 18;
  }

  function plan(groups, includeBack, available) {
    let count = 0;
    let total = 0;
    for (const group of groups) {
      total += wantsBack(group, includeBack) ? 2 : 1;
      if (total <= available) count++;
    }
    return { count, total };
  }

  root.AutoListerBatchCredits = { plan, wantsBack };
  if (typeof module !== "undefined") module.exports = root.AutoListerBatchCredits;
})(globalThis);
