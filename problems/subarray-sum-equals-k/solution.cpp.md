## Approach

Use a prefix sum with a hash map counting how many times each prefix sum has occurred. For each index, `prefix[i] - k` gives the prefix sum we need to have seen earlier to form a subarray summing to k.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(n)

## C++20 Implementation

```cpp
#include <vector>
#include <unordered_map>
using namespace std;

class Solution {
public:
    int subarraySum(vector<int>& nums, int k) {
        unordered_map<int, int> prefixCount;
        prefixCount[0] = 1;
        int sum = 0, count = 0;
        for (int x : nums) {
            sum += x;
            if (prefixCount.contains(sum - k)) {
                count += prefixCount[sum - k];
            }
            prefixCount[sum]++;
        }
        return count;
    }
};
```

## Important Edge Cases

- Negative numbers: prefix sum can decrease
- k = 0: count subarrays summing to zero
- Single element equal to k: count is 1
