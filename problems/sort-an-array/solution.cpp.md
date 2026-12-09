## Approach

Use merge sort for guaranteed O(n log n) worst case. Recursively divide the array in half, sort each half, then merge.

## Complexity Analysis

- **Time Complexity:** O(n log n)
- **Space Complexity:** O(n) for the merge buffer

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> sortArray(vector<int>& nums) {
        mergeSort(nums, 0, (int)nums.size() - 1);
        return nums;
    }

private:
    void mergeSort(vector<int>& nums, int l, int r) {
        if (l >= r) return;
        int mid = l + (r - l) / 2;
        mergeSort(nums, l, mid);
        mergeSort(nums, mid + 1, r);
        merge(nums, l, mid, r);
    }

    void merge(vector<int>& nums, int l, int mid, int r) {
        vector<int> tmp(nums.begin() + l, nums.begin() + r + 1);
        int i = 0, j = mid - l + 1, k = l;
        while (i <= mid - l && j <= r - l) {
            if (tmp[i] <= tmp[j]) nums[k++] = tmp[i++];
            else nums[k++] = tmp[j++];
        }
        while (i <= mid - l) nums[k++] = tmp[i++];
        while (j <= r - l) nums[k++] = tmp[j++];
    }
};
```

## Important Edge Cases

- Already sorted array: still O(n log n) but merge does fewer writes
- Single element: returns immediately
- All identical elements: stable sort preserves order
