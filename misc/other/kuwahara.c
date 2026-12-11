#include <stdio.h>
#include <stdlib.h>

typedef struct {
    unsigned char r, g, b;
} Pixel;

typedef struct {
    int width, height;
    Pixel *data;
} Image;

typedef struct {
    unsigned char r, g, b;
} HSVPixel;

typedef struct {
    int width, height;
    Pixel *data;
} HSVImage;

int main(int argc, char *argv[]) {
    // Open the image file
    FILE *fp = fopen(argv[1], "rb");
    if (!fp) {
        printf("Error: could not open image file\n");
        return 1;
    }

    // Read the BMP header
    unsigned char header[54];
    fread(header, sizeof(unsigned char), 54, fp);

    // Extract the image dimensions
    // Gets pointer, calls it an int pointer, and then dereferences it
    int width = *(int*)&header[18];
    int height = abs(*(int*)&header[22]);

    // Allocate memory for the pixel data
    Pixel *data = (Pixel*)malloc(width * height * sizeof(Pixel));

    // Read the pixel data
    fseek(fp, *(int*)&header[10], SEEK_SET);
    fread(data, sizeof(Pixel), width * height, fp);

    // Close the file
    fclose(fp);

    // Create an Image struct to hold the data
    Image img = { width, height, data };

    // Now you can access the pixel data like this:
    Pixel p = img.data[10 * width + 20];
    printf("Pixel at (10, 20): (%d, %d, %d)\n", p.r, p.g, p.b);

    // Don't forget to free the memory when you're done
    free(data);

    return 0;
}

// HSVImage convert_rgb_to_hsv(Image old_image) {
    
// }
