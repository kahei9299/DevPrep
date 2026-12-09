## Approach

Count frequencies with a hash map, then use bucket sort. Create buckets indexed by frequency; each bucket holds elements with that frequency. Iterate buckets from highest frequency down and collect k elements.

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
    vector<int> topKFrequent(vector<int>& nums, int k) {
        unordered_map<int, int> freq;
        for (int x : nums) freq[x]++;

        int n = (int)nums.size();
        vector<vector<int>> buckets(n + 1);
        for (auto& [val, cnt] : freq) {
            buckets[cnt].push_back(val);
        }

        vector<int> result;
        for (int i = n; i >= 0 && (int)result.size() < k; i--) {
            for (int val : buckets[i]) {
                result.push_back(val);
                if ((int)result.size() == k) break;
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- k equals number of distinct elements: return all
- All elements identical: single element with frequency n
- k = 1: return the most frequent element
